//! Click-to-select subject and the Windows right-click menu entry.

use image::{ImageFormat, RgbaImage};

use crate::AppError;

/// Keeps only the separate object under the clicked point and makes the rest
/// transparent. Objects that touch each other count as one.
fn keep_region_in(img: &mut RgbaImage, x: u32, y: u32) -> bool {
    const SOLID: u8 = 96;
    const FRINGE_STEPS: u32 = 8;
    let (w, h) = img.dimensions();
    if x >= w || y >= h || img.get_pixel(x, y)[3] < SOLID {
        return false;
    }
    let (w, h) = (w as usize, h as usize);
    let alpha: Vec<u8> = img.pixels().map(|p| p[3]).collect();
    let neighbours = |i: usize| {
        let (px, py) = (i % w, i / w);
        [
            (px > 0).then(|| i - 1),
            (px + 1 < w).then(|| i + 1),
            (py > 0).then(|| i - w),
            (py + 1 < h).then(|| i + w),
        ]
    };
    let mut keep = vec![false; w * h];
    let start = y as usize * w + x as usize;
    keep[start] = true;
    let mut stack = vec![start];
    let mut all = vec![start];
    while let Some(i) = stack.pop() {
        for n in neighbours(i).into_iter().flatten() {
            if !keep[n] && alpha[n] >= SOLID {
                keep[n] = true;
                stack.push(n);
                all.push(n);
            }
        }
    }
    // Take the soft edge around the object with it.
    let mut frontier = all;
    for _ in 0..FRINGE_STEPS {
        let mut next = Vec::new();
        for &i in &frontier {
            for n in neighbours(i).into_iter().flatten() {
                if !keep[n] && alpha[n] > 0 && alpha[n] < SOLID {
                    keep[n] = true;
                    next.push(n);
                }
            }
        }
        frontier = next;
    }
    for (i, px) in img.pixels_mut().enumerate() {
        if !keep[i] {
            px[3] = 0;
        }
    }
    true
}

#[tauri::command]
pub async fn keep_region(
    app: tauri::AppHandle,
    result_path: String,
    x: u32,
    y: u32,
) -> Result<String, AppError> {
    tauri::async_runtime::spawn_blocking(move || {
        let mut img = image::open(&result_path)
            .map_err(|e| AppError::DecodeFailed(format!("result image: {e}")))?
            .to_rgba8();
        if !keep_region_in(&mut img, x, y) {
            return Err(AppError::Io("Click on the subject you want to keep.".into()));
        }
        let dir = crate::results_dir(&app)?.join("picked");
        std::fs::create_dir_all(&dir).map_err(|e| AppError::Io(e.to_string()))?;
        let n = crate::RESULT_COUNTER.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
        let path = dir.join(format!("picked-{}-{n}.png", std::process::id()));
        img.save_with_format(&path, ImageFormat::Png)
            .map_err(|e| AppError::EncodeFailed(e.to_string()))?;
        Ok(path.display().to_string())
    })
    .await
    .map_err(|e| AppError::Io(format!("select task panicked: {e}")))?
}

/// The image Cutout was started with (from the right-click menu), if any.
#[tauri::command]
pub fn launch_file() -> Option<String> {
    let arg = std::env::args().nth(1)?;
    std::path::Path::new(&arg).is_file().then_some(arg)
}

#[cfg(windows)]
mod shell {
    use std::os::windows::process::CommandExt;
    use std::process::Command;

    const EXTENSIONS: [&str; 8] = [".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tif", ".tiff", ".gif"];

    fn key(ext: &str) -> String {
        format!(r"HKCU\Software\Classes\SystemFileAssociations\{ext}\shell\Cutout")
    }

    fn reg(args: &[&str]) -> std::io::Result<bool> {
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        Ok(Command::new("reg")
            .args(args)
            .creation_flags(CREATE_NO_WINDOW)
            .output()?
            .status
            .success())
    }

    pub fn enabled() -> bool {
        reg(&["query", &key(".png")]).unwrap_or(false)
    }

    pub fn set(on: bool) -> std::io::Result<()> {
        let exe = std::env::current_exe()?.display().to_string();
        let command = format!("\"{exe}\" \"%1\"");
        for ext in EXTENSIONS {
            let base = key(ext);
            if on {
                let ok = reg(&["add", &base, "/ve", "/d", "Remove background with Cutout", "/f"])?
                    && reg(&["add", &base, "/v", "Icon", "/d", &exe, "/f"])?
                    && reg(&["add", &format!(r"{base}\command"), "/ve", "/d", &command, "/f"])?;
                if !ok {
                    return Err(std::io::Error::other("Windows refused the registry change"));
                }
            } else {
                reg(&["delete", &base, "/f"])?;
            }
        }
        Ok(())
    }
}

/// `None` where the right-click menu isn't supported (not Windows).
#[tauri::command]
pub fn context_menu_state() -> Option<bool> {
    #[cfg(windows)]
    return Some(shell::enabled());
    #[cfg(not(windows))]
    None
}

#[tauri::command]
pub fn set_context_menu(enabled: bool) -> Result<(), AppError> {
    #[cfg(windows)]
    return shell::set(enabled).map_err(|e| AppError::Io(e.to_string()));
    #[cfg(not(windows))]
    {
        let _ = enabled;
        Err(AppError::Io("Only available on Windows.".into()))
    }
}
