//! Object eraser: removes things the user painted over and fills the gap so the
//! photo still looks whole (inpainting), with the LaMa model.
//!
//! LaMa works on 512x512 pictures. So Cutout cuts out a square around the
//! painted area (with plenty of surroundings for the model to copy from), runs
//! the model on that square, and pastes the filled pixels back only where the
//! user painted (with a soft edge). Everything else stays exactly as it was,
//! at the photo's full resolution.

use std::path::Path;

use image::imageops::{self, FilterType};
use image::{DynamicImage, GrayImage, Luma, RgbImage};
use serde::Deserialize;

use crate::AppError;

/// File name of the inpainting model.
pub const ERASER_FILE: &str = "lama_fp32.onnx";

/// The model works on pictures of this size.
const SIZE: u32 = 512;

/// One brush stroke over the photo, in the photo's own pixels.
#[derive(Debug, Clone, Deserialize)]
pub struct EraseStroke {
    pub radius: f32,
    pub points: Vec<[f32; 2]>,
}

/// Fills a round dot into the mask.
fn stamp(mask: &mut GrayImage, cx: f32, cy: f32, r: f32) {
    let (w, h) = (mask.width() as i64, mask.height() as i64);
    let x0 = ((cx - r).floor() as i64).max(0);
    let x1 = ((cx + r).ceil() as i64).min(w - 1);
    let y0 = ((cy - r).floor() as i64).max(0);
    let y1 = ((cy + r).ceil() as i64).min(h - 1);
    let r2 = r * r;
    for y in y0..=y1 {
        let dy = y as f32 - cy;
        for x in x0..=x1 {
            let dx = x as f32 - cx;
            if dx * dx + dy * dy <= r2 {
                mask.put_pixel(x as u32, y as u32, Luma([255]));
            }
        }
    }
}

/// Paints the strokes into a mask the size of the photo (255 = remove this).
/// Strokes are made a little wider than drawn, so the object's edge and its
/// shadow are not left behind.
fn rasterize_mask(width: u32, height: u32, strokes: &[EraseStroke]) -> GrayImage {
    let pad = (width.max(height) as f32 * 0.004).max(2.0);
    let mut mask = GrayImage::new(width, height);
    for stroke in strokes {
        let r = stroke.radius.max(1.0) + pad;
        let step = (r * 0.4).max(1.0);
        let mut last: Option<[f32; 2]> = None;
        for &p in &stroke.points {
            match last {
                None => stamp(&mut mask, p[0], p[1], r),
                Some(q) => {
                    let (dx, dy) = (p[0] - q[0], p[1] - q[1]);
                    let dist = (dx * dx + dy * dy).sqrt();
                    let n = (dist / step).ceil().max(1.0) as u32;
                    for i in 1..=n {
                        let t = i as f32 / n as f32;
                        stamp(&mut mask, q[0] + dx * t, q[1] + dy * t, r);
                    }
                }
            }
            last = Some(p);
        }
    }
    mask
}

/// The smallest rectangle (left, top, right, bottom, all inclusive) that holds
/// every painted pixel, or None when nothing is painted.
fn mask_bounds(mask: &GrayImage) -> Option<(u32, u32, u32, u32)> {
    let w = mask.width() as usize;
    let mut bounds: Option<(u32, u32, u32, u32)> = None;
    for (y, row) in mask.as_raw().chunks(w).enumerate() {
        let Some(first) = row.iter().position(|&v| v > 0) else {
            continue;
        };
        let last = row.iter().rposition(|&v| v > 0).unwrap_or(first);
        let (y, first, last) = (y as u32, first as u32, last as u32);
        bounds = Some(match bounds {
            None => (first, y, last, y),
            Some((l, t, r, b)) => (l.min(first), t.min(y), r.max(last), b.max(y)),
        });
    }
    bounds
}

/// The square (x, y, width, height) that goes through the model: the painted
/// area with a lot of room around it. When the painted area is too big for a
/// square inside the photo, the whole photo is used.
fn plan_crop(width: u32, height: u32, bounds: (u32, u32, u32, u32)) -> (u32, u32, u32, u32) {
    let bw = bounds.2 - bounds.0 + 1;
    let bh = bounds.3 - bounds.1 + 1;
    let wanted = ((bw.max(bh) as f32) * 2.0).max(256.0).round() as u32;
    let side = wanted.min(width.min(height));
    if bw > side || bh > side {
        return (0, 0, width, height);
    }
    let cx = bounds.0 + bw / 2;
    let cy = bounds.1 + bh / 2;
    let x = cx.saturating_sub(side / 2).min(width - side);
    let y = cy.saturating_sub(side / 2).min(height - side);
    (x, y, side, side)
}

/// Removes what the strokes cover and fills the gap. Returns the new photo.
pub fn erase(
    model_path: &Path,
    image: &DynamicImage,
    strokes: &[EraseStroke],
) -> Result<RgbImage, AppError> {
    let mut photo = image.to_rgb8();
    let (width, height) = photo.dimensions();

    let mask = rasterize_mask(width, height, strokes);
    let bounds = mask_bounds(&mask)
        .ok_or_else(|| AppError::Io("Paint over the object you want to remove first.".into()))?;
    let (cx, cy, cw, ch) = plan_crop(width, height, bounds);

    let crop_photo = imageops::crop_imm(&photo, cx, cy, cw, ch).to_image();
    let crop_mask = imageops::crop_imm(&mask, cx, cy, cw, ch).to_image();

    let small_photo = imageops::resize(&crop_photo, SIZE, SIZE, FilterType::CatmullRom);
    let small_mask = imageops::resize(&crop_mask, SIZE, SIZE, FilterType::Triangle);

    // The model takes the picture as 0..1 values in R, G, B order and a mask
    // of 0 (keep) and 1 (fill in).
    let n = (SIZE * SIZE) as usize;
    let mut image_chw = vec![0f32; 3 * n];
    for (i, px) in small_photo.pixels().enumerate() {
        for c in 0..3 {
            image_chw[c * n + i] = px[c] as f32 / 255.0;
        }
    }
    let mask_flat: Vec<f32> = small_mask
        .pixels()
        .map(|p| if p[0] >= 32 { 1.0 } else { 0.0 })
        .collect();

    let output = crate::inference::run_inpaint(model_path, image_chw, mask_flat, SIZE as usize)?;
    if output.len() != 3 * n {
        return Err(AppError::InferenceFailed(format!(
            "the eraser model returned {} values, expected {}",
            output.len(),
            3 * n
        )));
    }

    // Some exports return 0..1, others 0..255. Tell them apart by the range.
    let max = output.iter().cloned().fold(0.0f32, f32::max);
    let scale = if max <= 2.0 { 255.0 } else { 1.0 };
    let mut small_filled = RgbImage::new(SIZE, SIZE);
    for (i, px) in small_filled.pixels_mut().enumerate() {
        for c in 0..3 {
            px[c] = (output[c * n + i] * scale).round().clamp(0.0, 255.0) as u8;
        }
    }
    let filled = imageops::resize(&small_filled, cw, ch, FilterType::CatmullRom);

    // Paste the filled pixels back where the user painted, fading out at the
    // edge so no seam shows.
    let soft = imageops::blur(&crop_mask, (cw.max(ch) as f32 * 0.004).max(1.5));
    for y in 0..ch {
        for x in 0..cw {
            let m = soft.get_pixel(x, y)[0] as f32 / 255.0;
            if m <= 0.0 {
                continue;
            }
            let new = filled.get_pixel(x, y);
            let old = photo.get_pixel_mut(cx + x, cy + y);
            for c in 0..3 {
                old[c] = (old[c] as f32 * (1.0 - m) + new[c] as f32 * m).round() as u8;
            }
        }
    }
    Ok(photo)
}
