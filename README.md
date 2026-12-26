# Cutout

Remove image backgrounds on your own computer. No account, no upload, no
subscription, no resolution limit. Everything runs offline.

**Website: https://getcutout.pages.dev/**

## Demo

![Cutout screenshot](docs/screenshot.png)

https://github.com/user-attachments/assets/6aed57b8-a1c2-4c5d-8acc-17a72fbd23e2

https://github.com/user-attachments/assets/6539456f-e150-4a4b-8e6d-6c7438f2d857

## New in 2.4.0

<!-- Screenshots: only the newest "New in" section has them. When a new version is
     released, take the screenshots out of the older sections so this page stays
     short. The image files stay in docs/. -->

### A new look

One large preview instead of two small ones, with **Hold to see original**
(or the Space bar). The tools sit in a bar on the left, background squares sit
under the picture, and editing and export options open in a side panel.
Settings are split into tabs, and the start screen shows your recent pictures
(the list stays on your computer and has a **Clear** button). On Windows the
title bar now holds the file name and the model list. The default colors are
new; your custom themes still work.

### Keyboard shortcuts

**P** pick subject, **O** erase object, **B** touch up, **C** before and
after, **M** compare two models, **Space** see the original, **Ctrl+E**
export and **Ctrl+C** copy.

### New tools

- **Pick subject:** click the one subject to keep. Subjects that touch each
  other count as one.
- **Compare two models:** run a second model on the same photo and keep the
  better result.
- **Hair and fur:** a slider that makes soft edges follow the detail in the
  photo. The effect can be subtle.

### New ways to export

- **Export mask** saves the black and white mask.
- **Several sizes at once:** tick the sizes and save them to one folder.
- **Passport photo sizes** (35 x 45 mm and 2 x 2 in) with a white background.
  There is no face detection, so set the head size with **Subject position**
  and check your country's rules.

### Less clicking

- **Watch a folder:** new pictures in it are cut out and saved to another
  folder while Cutout is open.
- **Right-click menu (Windows):** turn on **Remove background with Cutout** in
  Settings. Windows 11 lists it under "Show more options". Turn it off before
  uninstalling.
- **Batch filmstrip:** open a finished picture from the contact sheet and
  switch between pictures along the bottom.

## New in 2.3.0

### Object eraser

Press **Erase object**, paint over something in the photo (a person, a sign,
a stain) and press **Erase it**. Cutout removes it and fills the gap so the
photo still looks whole. You can erase several things, undo, and then remove
the background of the edited photo. It uses the LaMa model, which runs on the
CPU and works on the area around what you painted, so the rest of the photo
stays exactly as it was, at full resolution. The Full installer includes the
model; with Lite, macOS and Linux you download it once in **Settings >
Models**.

### Batch contact sheet

After a batch finishes, switch from **List** to **Contact sheet** to see every
finished cutout at a glance. Flip the backdrop between checkerboard, light and
dark to spot bad edges without opening each file. Click a cutout to flag it,
then press **Touch up flagged** to open only those images, one after another,
in the touch-up brush. Export All uses the touched-up results.

### File names and presets

Export options has a new **File name** pattern: `{name}` is the original file
name and `{n}` is the number in a batch, for example `{name}-cutout` or
`product-{n}`. It is saved with your presets.

### Low-memory mode and a lighter app

**Settings > Memory and speed** adds **Low-memory mode** (Auto turns it on
below about 10 GB of RAM) and **Processing resolution** (Full or Reduced).
Low-memory mode starts on the lighter Balanced model, marks the models that
use a lot of memory, frees the model after a minute without use, and runs the
AI at a reduced size. Reduced runs the AI at about 75% of a model's size: less
memory and faster, but very fine detail such as hair can come out a little
rougher. In every mode only one model stays in memory (the others are freed
when you switch, and the loaded one after five idle minutes), a batch frees
the cached photo when it starts, and on Windows Cutout runs at a lower
priority while a cutout is made so the rest of the PC stays responsive.

### Portable version

The release also has Windows **portable ZIPs** (Full and Lite): unzip anywhere
and run `Cutout.exe`, no installer. Settings and downloaded models are still
kept in your AppData folder.

### Which GPU ran it

The status line after a cutout now ends with **CPU** or **GPU (DirectML)**, and
**Settings > GPU acceleration** shows the reason when the GPU couldn't be used.

## New in 2.2.0

### Custom themes

**Settings > Custom themes** lets you pick a built-in theme (Midnight Blue,
Forest, Sunset, Paper, Rose), or press **Customize** to make your own:
accent, background, panel and text colors, plus an optional background
picture with blur, dimming and see-through panels, and a fit option (fill,
fit inside or tile). Save a theme under a name, switch between saved themes,
and **Export** / **Import** a theme as a single `.cutouttheme` file (the
picture travels inside it). Pictures are copied into Cutout's own data folder.
Picking Dark, Light or System switches a custom theme off again.

### Subject position

When a size preset is chosen (Export options > Size), a new **Subject
position** section lets you change the subject's size, the padding around it,
and move it left, right, up or down. You can also drag the cutout in the
Result preview to move it.

### Lite installer

The release has two Windows installers. **Full** contains every model and
works offline. **Lite** is much smaller and contains only the Fast model; the
other models (Balanced, Best, Best+) are downloaded when you click Download in
**Settings > Models** (or choose **More models...** in the model list). Each
download is checked against a checksum before it is used, and you can remove
it again. Cutout only goes online when you click Download.

### Linux GPU acceleration (experimental)

Linux can now use the GPU through WebGPU. It is experimental: **Auto still
uses the CPU on Linux**, and you switch it on in Settings > GPU acceleration.
It needs working Vulkan graphics drivers. If the GPU can't be used, Cutout
falls back to the CPU.

Also fixed: the Linux AppImage showed a blank window on newer distributions
(Fedora 44 with a recent Mesa). Thanks to Voicedrew11 for finding the cause.

## New in 2.1.0

### GPU acceleration: Auto, On or Off

Open **Settings > GPU acceleration**.

- **Auto** (the default) uses your graphics card only when it is a dedicated
  one, meaning a separate card with its own memory. Graphics built into the
  processor stay off, because they were slower than the CPU in our test:
  about 81 seconds versus 22 seconds for one image on a PC with integrated
  Ryzen graphics.
- **On** always tries the GPU. **Off** always uses the CPU. Both override Auto.
- If the GPU can't run a model, Cutout switches to the CPU by itself, so
  nothing breaks. The Settings screen tells you what Auto decided.

Windows uses DirectML, which works with NVIDIA, AMD and Intel graphics. We
have only been able to test it on integrated graphics so far, not on a
dedicated card. GPU support on macOS is experimental and untested; on Apple
Silicon Macs the graphics are built into the chip, so Auto uses the CPU
there. Linux uses the CPU in this version (2.2.0 adds experimental Linux GPU
support, see above).

### Check for updates

**Settings > Updates > Check for updates** tells you if a newer version is
available and opens the download page. Cutout only connects to GitHub when you
click that button, never by itself.

## Community

Encounter any bugs, technical problems or have some feedback? Join the
Discord server: https://discord.gg/BZK6sst4KX

You can also open an issue: https://github.com/gserect-gif/cutout-app/issues

Reddit community: https://www.reddit.com/r/CutOutApp/

## Support

Cutout is free and open source, and it stays that way: no ads, no
subscription, no paywalls. If you want to say thanks, you can buy me a coffee:
https://buymeacoffee.com/gserectgif . Donations are optional and everyone gets
the same app.

## Features

- Drag and drop, browse, or paste an image (PNG, JPG, WebP, BMP, TIFF, GIF)
- Batch mode: pick several images or a whole folder (subfolders included) and
  export everything at once
- Four built-in AI models, from fast to best quality (see below), plus your
  own: import any compatible ONNX model and give it a name and description
- Output keeps the original resolution. Export as PNG, JPG or WebP
- Backgrounds: transparent, any solid color (color wheel, hex field, or an
  eyedropper that picks a color from anywhere on screen), a two-color
  gradient with an angle, a picture of your choice, or a blurred copy of your
  own photo
- Edge controls: a softness slider (sharper or softer), shrink or grow the
  cutout's edge, and color defringe to remove leftover halos
- Sticker outline with a color and width, and a soft drop shadow
- Brightness, contrast and saturation, flip and rotate
- Size presets (square, portrait, story, thumbnail, ID photo, profile
  picture, banner) or your own custom width and height, and auto-crop to trim
  the empty space around the subject
- Saved presets: name a whole look and bring it back with one click
- Touch-up brush to restore or erase parts the AI got wrong, with undo and
  redo
- Before/after compare slider
- Paste an image with Ctrl+V, copy the finished cutout to the clipboard, or
  drag it straight out of the window into another app
- Live preview: the Result pane shows every setting before you export
- Remembers its window size and position
- Zoom and pan the preview, Dark / Light / System theme, custom themes with
  your own colors and background picture
- Move and resize the subject on a size preset's canvas (or drag it)
- Full and Lite Windows installers; Lite downloads the bigger models on demand
- Cancel any run at any time (Esc works too)
- GPU acceleration that picks itself: Auto uses a dedicated graphics card and
  skips integrated graphics, with manual On and Off
- Check for updates button (only connects to GitHub when you click it)
- Object eraser: paint over something in the photo and Cutout removes it and
  fills the gap
- Batch contact sheet with a checkerboard, light or dark backdrop, flagging of
  bad edges and a touch-up pass over only the flagged images
- File name patterns for exports, saved with presets
- Low-memory mode and a processing resolution setting for PCs with little RAM
- Portable Windows ZIPs (no installer)

## Install (Windows)

1. Download `Cutout_x.y.z_x64-setup.exe` (Full, works offline) or
   `Cutout_x.y.z_x64-lite-setup.exe` (Lite, small, downloads models on
   demand) from the Releases page.
2. Run it.

Prefer no installer? Download `Cutout_x.y.z_x64_portable.zip` (Full) or
`Cutout_x.y.z_x64_portable-lite.zip` (Lite), unzip it anywhere and run
`Cutout.exe`. It needs the Microsoft WebView2 runtime, which Windows 11 and
most Windows 10 PCs already have.

**Windows may show a blue "Windows protected your PC" (SmartScreen) warning.**
This appears for any new app that isn't code-signed with a paid certificate,
and Cutout isn't signed yet. It doesn't mean anything is wrong with the file.
To continue, click **More info**, then **Run anyway**. You only need to do
this once.

## System requirements

- Windows 10 or 11, 64-bit
- A processor with **AVX2** support. This covers most PCs made since about
  2013-2015. Older CPUs (for example AMD A-series "Kaveri" chips and Intel
  Sandy/Ivy Bridge) can't run the AI engine, and Cutout will tell you so when
  it starts.
- 8 GB of RAM or more recommended. The Best models briefly use several GB
  while processing an image. With less memory, **Low-memory mode** (Settings >
  Memory and speed) uses a lighter default and a smaller processing size.
- No GPU needed. Cutout runs on the CPU. If you have a dedicated graphics
  card, the Auto setting uses it for a speedup (see "New in 2.1.0").

## Models

| Name | Speed | Notes |
| --- | --- | --- |
| Fast | quickest | Good for simple subjects and quick checks |
| Balanced | fast | Good everyday default |
| Best | slower | Fine detail such as hair |
| Best+ | slowest | Sharpest results, best for final exports |

Licenses and credits for each model are in `THIRD_PARTY_NOTICES.md`.

The **Object eraser** uses a separate model, LaMa (`lama_fp32.onnx`), which is
not in the table above because it doesn't cut out backgrounds. It runs on the
CPU, and it is included in the Full installer and a download for everything
else (Settings > Models).

### Your own models

Open **Settings > Custom models**, choose a `.onnx` file, give it a name and a
description, pick the model type and its input size, and click **Add model**.
It then appears in the model list next to the built-in ones, and the
description shows when you hover it.

The model must take a single RGB image and return a single-channel mask the
same size as its input. Pick the type it was trained like:

| Type | Input size | Examples |
| --- | --- | --- |
| BiRefNet style | 1024 | BiRefNet models |
| IS-Net style | 1024 | `isnet-general-use`, `isnet-anime` |
| U2-Net style | 320 | `u2netp`, `u2net_human_seg`, `silueta` |

A wrong type or input size gives bad cutouts or an error. Imported models are
copied into Cutout's own data folder, so you can delete the original file.
You are responsible for the license of any model you add.

## Privacy

Cutout never connects to the internet to process images. Your pictures stay
on your computer. The only times Cutout connects to anything are when you
click **Check for updates** in Settings, which asks GitHub for the latest
version number, and when you click **Download** for a model (Lite installer),
which fetches it from this version's GitHub release. (The Windows installer
may download Microsoft's WebView2 component if your PC doesn't already have
it.)

## Troubleshooting

Cutout writes a small log to `%TEMP%\cutout-perf.log` each time it starts.
If something goes wrong, attach that file when you report the problem.

## Build from source

You need Node.js (LTS), Rust, and on Windows the Microsoft C++ Build Tools
("Desktop development with C++"). WebView2 is preinstalled on Windows 11.

1. The AI models are not stored in git. Put these four files in `models/` (and
   the optional fifth, `lama_fp32.onnx`, if you want the object eraser):

   | File | Download |
   | --- | --- |
   | `model.onnx` | https://huggingface.co/onnx-community/BiRefNet_lite-ONNX/resolve/main/onnx/model.onnx |
   | `model_fp16.onnx` | https://huggingface.co/onnx-community/BiRefNet-ONNX/resolve/main/onnx/model_fp16.onnx |
   | `isnet-general-use.onnx` | https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx |
   | `u2netp.onnx` | https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx |
   | `lama_fp32.onnx` (optional, object eraser) | https://huggingface.co/Carve/LaMa-ONNX/resolve/main/lama_fp32.onnx |

2. Install dependencies: `npm install`
3. Run in development: `npm run tauri dev` (the first build takes a while)
4. Build the installer: `npm run tauri build`

On Windows the installer is written to
`src-tauri/target/release/bundle/nsis/`.

## Install (macOS, Apple Silicon)

Download the `.dmg`, open it and drag Cutout to Applications. Intel Macs are
not supported, because the AI engine has no Intel-Mac version.

Cutout isn't notarized by Apple, so macOS blocks the first launch. To open
it anyway: try to open Cutout once, then go to **System Settings > Privacy &
Security**, scroll down and click **Open Anyway**. If macOS says the app is
"damaged", run this once in Terminal and try again:

```bash
xattr -cr /Applications/Cutout.app
```

## Install (Linux, x86_64)

- **Debian / Ubuntu:** `sudo apt install ./Cutout_x.y.z_amd64.deb`
- **Any distro:** download the `.AppImage`, run `chmod +x Cutout_*.AppImage`,
  then double-click it or run it from a terminal.

Needs Ubuntu 24.04 or newer (or a distro with an equally new system
libraries) and a processor
with AVX2. On Linux, if the AVX2 check fails Cutout can only print a message
to the terminal, so launch it from a terminal if it won't start.

The macOS and Linux builds are new and have had less testing than Windows.

## Build the installers with GitHub Actions

`.github/workflows/build.yml` builds Windows, macOS and Linux installers on
GitHub's servers. Run it from the Actions tab (**Build installers > Run
workflow**) and download the installers from the run page, or push a tag such
as `v2.4.0` to get a draft Release with all three attached.

## License

Cutout is MIT licensed (see `LICENSE`). Bundled models and libraries have
their own licenses, listed in `THIRD_PARTY_NOTICES.md`.
