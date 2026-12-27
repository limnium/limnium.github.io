---
title: "Windows Recycle Bin, a Linux tray, and broader media dedup: ALAC, Opus, planar TIFF, Matroska/WebM, and AV1"
description: "Limnium moves files to the Windows Recycle Bin through SHFileOperationW, adds a pure-Rust Linux StatusNotifierItem tray, and expands perceptual dedup to ALAC/AIFF/CAF/ADPCM/Opus audio, planar TIFF, Matroska/WebM audio, and AV1 in Matroska/WebM."
author: "Limnium"
date: 2026-12-19
subjects:
  - Limnium
  - Platforms
  - Deduplication
  - Audio
  - Video
---

This round completes the platform cleanup path on Windows, gives Linux the same tray controls as macOS, and widens perceptual duplicate detection across more audio, TIFF, and video containers.

## Windows Recycle Bin moves

Confirmed cleanup on Windows now moves files into the Recycle Bin through `SHFileOperationW` on a dedicated STA thread (`CoInitializeEx`) with `FO_DELETE` and `FOF_ALLOWUNDO | FOF_NOCONFIRMATION | FOF_SILENT | FOF_NOERRORUI`. The shell does not return the generated `$R…` name, so reports record the deterministic `$Recycle.Bin` marker as the destination while keeping the original path in the move entry. Dry runs validate the plan and report the marker without touching disk.

Windows Recycle Bin moves have no programmatic undo. If a batch fails halfway, earlier files stay in the Recycle Bin and the error says how many remain — restore them from Explorer or from the plan's pre-cleanup vault snapshot — instead of claiming a rollback. Items the Recycle Bin cannot accept (for example files larger than the per-volume allowance, or volumes with the Recycle Bin disabled) may be permanently removed by Windows, so keep the vault backup. An explicit `--trash-dir` still selects a same-volume rename, and if the native API is unavailable the previous `--trash-dir` requirement remains.

## Linux StatusNotifierItem tray

On Linux the app now serves its tray directly over the session D-Bus with a pure-Rust `org.kde.StatusNotifierItem` + `com.canonical.dbusmenu` service (`zbus` 5 on a background thread; no C dependency and no GPUI tray API). When a session bus and an SNI host (KDE Plasma, XFCE panel, GNOME AppIndicator extension, waybar) are present, the menu offers Open Limnium, Back Up Now, Pause/Resume, a status line, and live backup progress. With no bus or no host it is a graceful no-op: Settings explains the requirement and the in-app status bar plus `limnium schedule --pause` / `--resume` remain. Windows still has no tray under GPUI 0.2.2.

## Broader perceptual dedup

Audio fingerprinting now covers ALAC, AIFF/AIFC PCM, CAF PCM and IMA4 ADPCM, WAV MS/IMA ADPCM, and Ogg Opus alongside WAV/PCM, MP3, FLAC, Ogg Vorbis, and M4A/AAC — plus Matroska/WebM audio (Vorbis, FLAC, MP3, AAC, PCM, Opus) routed by track table. TIFF decoding accepts planar (`PlanarConfiguration` 2) gray, gray+alpha, RGB, and RGBA layouts across LZW, Deflate, PackBits, and JPEG-in-TIFF, reordering planes into chunky RGB before hashing. AV1 video keyframes now come from Matroska/WebM (`V_AV1`) as well as MP4/MOV, using a bounded EBML reader. Audio, image, and video fingerprints never cluster with each other.

## Honest residuals

Still out of scope: HEVC, H.264, and VP9 video; AVIF/HEIC image sequences (`avis`/`heics`); TIFF `RGBPalette`; and ADPCM in AIFF/AIFC. Animated WebP/GIF hash their first frame only, and the Windows tray, Finder File Provider, and Spotlight importer remain platform gaps. Full details are on the [features page](/features/) and in the [docs](/docs/).
