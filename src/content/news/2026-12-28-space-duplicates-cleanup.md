---
title: "Space, duplicates and safe cleanup: sunburst, reclaim plans and perceptual dedup"
description: "Limnium's space explorer covers the DaisyDisk and Gemini ground — a live volume sunburst, space history and diff, a smart junk scanner, a recurring duplicates monitor — and adds what matters after the click: an exact plan id, a pre-cleanup vault snapshot, undo, and OS-native Trash on three platforms. Perceptual duplicate detection grew from images and audio to HDR video keyframes, measured on a synthetic 100,000-file tree."
author: "Limnium"
date: 2026-12-28
publishedAt: "2026-12-28T05:37:08+08:00"
subjects:
  - Limnium
  - Space explorer
  - Duplicates
  - Cleanup
---

Space tools show where the gigabytes went, then hand you a delete button.
Limnium now covers the same ground — the live volume sunburst, the space
history, the junk scan, the duplicates — and adds what matters after the click: a
pre-cleanup vault snapshot, an exact-plan-id confirmation, and an undo that
brings the files back. Two site posts are folded into this page; each former URL
redirects to its entry at the end.

The second thread is coverage. Perceptual duplicate detection started the wave
with images and audio and ended it decoding HDR video keyframes, palette TIFF,
MACE audio, and AV1-in-Matroska. Both threads are measured, and both are bounded
by the Trust law, which is explained once in the standalone
[Trust law, confirmation, and vault-backed undo](/blog/2026-12-19-trust-law-safe-cleanup/)
post. Evidence lives in the
[0.1.0 release notes](https://github.com/limnium/limnium/releases/tag/v0.1.0)
and the repository's
[space and duplicates guide](https://github.com/limnium/limnium/blob/main/docs/space-duplicates.md).

## See where the space went

`limnium space scan ~/Downloads` produces a deterministic live summary: logical
bytes, hardlink-aware unique bytes, allocated blocks, top directories, largest
files, and reported errors. Symlinks are never followed and hardlinks are counted
once. `space history`, `space diff`, `space snapshot`, and `space overview` add
per-snapshot growth, time-travel folder deltas, and live-versus-vault savings.
The desktop Explorer renders a live sunburst with a text-labelled summary and
legend. Live rows get Reveal in Finder or Show in the file manager, and largest
files Open with the system default app; missing, escaping, or out-of-root paths
are refused. macOS rows later gained a Quick Look panel, covered in
[One codebase, three desktops](/blog/2026-12-28-desktop-platforms-packages/).

## Cleanup you can undo

`limnium reclaim simulate` is read-only, combining a retention preview, cleanup
candidates, tier projection, monthly cost, and a disk-fill forecast.
`reclaim cleanup` writes a sorted plan carrying a content fingerprint, size,
mtime, and a deterministic `plan_id`; `--backup` snapshots the source first.
`reclaim execute --confirm <plan_id>` verifies the plan digest, revalidates every
file — a regular file, not a symlink, inside the source, with unchanged size,
mtime, and fingerprint — then moves to Trash by same-volume rename, never
deleting, and rolls back completed moves on failure. `reclaim undo` restores the
pre-cleanup vault snapshot. The same flow runs over daemon IPC and in the GUI
with exact-plan-id confirmation.

`limnium space junk` finds cache, temp, logs, stale installers, old large files,
and empty entries under explicit roots only, with deterministic categories, age
gates, bounds, and symlink skipping. `--plan-out` (single root only) can attach a
backup and feeds the same confirmed flow. It was CLI and daemon IPC only at
first; the Review screen's smart junk panel arrived in the desktop UX wave
covered [separately](/blog/2026-12-21-desktop-ux-light-mode-finder-provider/).

## From a renamed directory to the OS Trash

On 18 December the honest note read: "Move-to-Trash is a rename into the
platform Trash directory (Windows requires `--trash-dir`), not an OS Trash API
wrapper." That changed within a day.

Confirmed cleanup on macOS now moves files to the OS-native Trash through the
`LimniumTrash.dylib` shim — `NSFileManager` Trash, with Finder Put Back — and on
Linux through the freedesktop.org Trash specification (`.trashinfo` plus a topdir
fallback), with a same-volume rename fallback and an explicit `--trash-dir`.
Reports record the actual destinations. Permission-denied scan errors in
`space scan` and `space junk` carry a deterministic `privilege_hint` suggesting
`sudo` or Administrator, and no escalation is attempted
([#139](https://github.com/limnium/limnium/pull/139)).

On Windows the same move goes through `SHFileOperationW` on a dedicated STA
thread (`CoInitializeEx`) with `FO_DELETE` and
`FOF_ALLOWUNDO | FOF_NOCONFIRMATION | FOF_SILENT | FOF_NOERRORUI`
([#140](https://github.com/limnium/limnium/pull/140)). The shell does not return
the generated `$R…` name, so reports record the deterministic `$Recycle.Bin`
marker as the destination while keeping the original path in the move entry, and
dry runs validate the plan and report the marker without touching disk.

The Windows boundary is stated rather than papered over: Recycle Bin moves have
no programmatic undo. If a batch fails halfway, earlier files stay in the Recycle
Bin and the error says how many remain — restore them from Explorer or from the
plan's pre-cleanup vault snapshot — instead of claiming a rollback. Items the
Recycle Bin cannot accept, such as files larger than the per-volume allowance or
volumes with the Recycle Bin disabled, may be permanently removed by Windows, so
keep the vault backup. An explicit `--trash-dir` still selects a same-volume
rename, and if the native API is unavailable the previous `--trash-dir`
requirement remains.

## Duplicates beyond exact hashes

Exact clusters compare the ordered content-defined chunk hashes. Near clusters
use Jaccard chunk-set overlap. Perceptual clustering uses pure-Rust 128-bit
aHash+dHash fingerprints over PNG, JPEG, BMP, PNM, WebP, GIF, and TIFF images —
canonicalized across the four 90-degree rotations, with a mean-luma penalty so
inverted images stay distinct — and 128-bit pitch-contour plus loudness-envelope
fingerprints over WAV, MP3, FLAC, Ogg Vorbis, M4A, and AAC audio. Magic bytes are
sniffed first, and audio and image fingerprints never cluster together.

Only exact clusters are auto-selectable under the Trust law. Near and perceptual
clusters stay review-only, and vault snapshots are never candidates.

## The format ladder, one wave at a time

Each release widened what a fingerprint can be computed from, and the widening is
the story of the wave. The decoders are pure Rust and bounded by a shared 64 MiB
file and 16M pixel cap.

- **HEIC/HEIF, AVIF, and AV1 keyframes**
  ([#139](https://github.com/limnium/limnium/pull/139)). HEIC/HEIF and AVIF
  stills, plus the first keyframe of AV1 video in MP4/MOV, joined the image
  fingerprint set. Decoding goes through `heifer` 0.10.1 and `heifer-av1-dec`
  0.10.1 — pure Rust, MSRV 1.85, no C, no dav1d, single-threaded. Container
  crop, rotation, and mirroring are applied, non-AV1 video tracks are skipped
  silently, and video fingerprints never cluster with image or audio ones.
- **ALAC, Opus, ADPCM, planar TIFF, Matroska audio, AV1 in WebM**
  ([#140](https://github.com/limnium/limnium/pull/140),
  [#142](https://github.com/limnium/limnium/pull/142)). Audio fingerprinting
  reached ALAC, AIFF/AIFC PCM, CAF PCM and IMA4 ADPCM, WAV MS/IMA ADPCM, and Ogg
  Opus, plus Matroska/WebM audio (Vorbis, FLAC, MP3, AAC, PCM, Opus) routed by
  track table. TIFF decoding accepted planar (`PlanarConfiguration` 2) gray,
  gray+alpha, RGB, and RGBA layouts across LZW, Deflate, PackBits, and
  JPEG-in-TIFF, reordering planes into chunky RGB before hashing. AV1 keyframes
  also came from Matroska/WebM (`V_AV1`) through a bounded EBML reader.
- **Image sequences, palette TIFF, HEVC, VP9, H.264**
  ([#143](https://github.com/limnium/limnium/pull/143)). HEIC/HEIF/AVIF image
  sequences (`avis`, `heics`) hash their first decoded sequence frame; 8-bit
  palette TIFF arrived for classic or BigTIFF strips with
  Deflate/PackBits/LZW/uncompressed and Predictor 1 or 2; and the first keyframe
  of HEVC, VP9, and H.264 video in ISOBMFF (MP4/MOV) and Matroska/WebM joined
  AV1 — HEVC through `heifer-hevc-dec`, VP9 through `vp9dec`, H.264 through
  `rusty_h264-decoder`.
- **Codec edges**
  ([#147](https://github.com/limnium/limnium/pull/147),
  [#150](https://github.com/limnium/limnium/pull/150)). AIFF-C IMA4 ADPCM; TIFF
  palette images at 1/2/4/8-bit depths in strips or tiles with Predictor 2 for
  8-bit; H.264 VUI colour metadata (range and BT.601/709/2020 matrix); dedicated
  VP9-in-ISOBMFF fixtures; then JPEG-in-TIFF palette images (8-bit grayscale
  index JPEG strips and tiles), sample-level Predictor 2 for 1/2/4/8-bit palette
  depths, AIFF-C MACE 3:1 and 6:1, and HDR.

The HDR step is the one worth spelling out. PQ and HLG metadata — H.264 VUI,
HEVC SPS VUI, and the AV1 sequence `color_config` — linearize through ST 2084 or
BT.2100 HLG, convert BT.2020 or Display P3 primaries to BT.709, apply extended
Reinhard, and encode to sRGB before hashing. The residual is stated: VP9 still
has no transfer-metadata path and so no HDR tone map, and the map is a
deterministic extended-Reinhard luma map without BT.2390 EETF or further gamut
mapping. Other AIFF-C codecs (`QDM2`, `Qclp`, `agsm`) remain unsupported,
animated WebP and GIF hash their first frame only, and TIFF `RGBPalette` is still
out of scope.

## 100k files, measured

The opt-in harness builds a synthetic 100,000-file tree — 80,600 text, 15,000
binary, 4,000 large, 400 images — and times release builds. On that tree a
whole-tree space scan takes about 1.5 s to JSON and 2.6 s as text; the full
exact, near, and perceptual duplicates scan finishes in 34.4 s; and the
perceptual image pass takes under 0.3 s. The budgets are documented in the
repository's space and duplicates guide, and the harness is opt-in rather than
part of default CI — building the tree costs about a third of a gigabyte of temp
disk, which is deliberate.

## Watch for new duplicates

`limnium schedule --duplicates-monitor 1h --duplicates-path ~/Pictures` is opt-in
and off by default. The first successful scan is a silent baseline; later ticks
detect new cluster keys deterministically and raise a `duplicates_found` alert to
the alert center and opt-in webhooks, with counts, reclaimable bytes, and capped
keys — never paths. State lands atomically in `duplicates-monitor.json`; missing
or symlinked paths are reported and skipped. It never deletes.

## What is still not covered

HEVC, H.264, and VP9 video, AVIF/HEIC image sequences, and palette or planar
TIFF were all open gaps during the wave and all closed by the end of it; the
residuals listed above are what remains. On the cleanup side, Trash is now the
OS Trash on all three platforms but the Windows Recycle Bin has no programmatic
undo, and directory entries — cache, temp, log, empty directory — are reported
rather than automatically removed. The Trust law is unchanged throughout: only
exact content-hash duplicates are auto-selectable, and everything similar goes to
a review queue.

## The posts folded into this page

- <span id="space-explorer"></span>**DaisyDisk and Gemini, exceeded: live
  sunburst, vault-backed safe cleanup, and perceptual dedup** — 2026-12-18 — the
  space scan family, reclaim simulate/cleanup/execute/undo, the junk scanner,
  exact, near, and perceptual clustering, the 100k-file harness, and the
  duplicates monitor.
- <span id="native-trash"></span>**Windows Recycle Bin, a Linux tray, and broader
  media dedup: ALAC, Opus, planar TIFF, Matroska/WebM, and AV1** — 2026-12-19 —
  `SHFileOperationW` and the Recycle Bin's honest undo boundary, plus the ALAC,
  Opus, planar TIFF, Matroska audio, and AV1-in-WebM fingerprinting. The Linux
  StatusNotifierItem tray from the same post is in
  [One codebase, three desktops](/blog/2026-12-28-desktop-platforms-packages/).
