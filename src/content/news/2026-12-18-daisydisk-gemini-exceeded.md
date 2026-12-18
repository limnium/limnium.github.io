---
title: "DaisyDisk and Gemini, exceeded: live sunburst, vault-backed safe cleanup, and perceptual dedup"
description: "Limnium now pairs a live volume sunburst and reclaim simulator with a confirmed vault-backed cleanup flow, a smart junk scanner, a recurring duplicate monitor, and perceptual duplicate detection across images and audio — pure Rust, no C, benchmarked on 100k files."
author: "Limnium"
date: 2026-12-18
subjects:
  - Limnium
  - Space explorer
  - Duplicates
  - Cleanup
---

Space tools show where the gigabytes went, then hand you a delete button.
Limnium now covers the same ground — and adds what matters after the click: a
pre-cleanup vault snapshot, an exact-plan-id confirmation, and an undo that
brings the files back. The same work adds perceptual duplicate detection across
images and audio, a recurring monitor, and 100k-file benchmark numbers.

## See where the space went

`limnium space scan ~/Downloads` produces a deterministic live summary:
logical bytes, hardlink-aware unique bytes, allocated blocks, top directories,
largest files, and reported errors; symlinks are never followed. `space
history`, `space diff`, `space snapshot`, and `space overview` add per-snapshot
growth, time-travel folder deltas, and live-versus-vault savings. The desktop
Explorer renders a live sunburst with a text-labelled summary and legend. Live
rows Reveal in Finder or Show in the file manager, and largest files Open with
the system default app; missing, escaping, or out-of-root paths are refused.

## Cleanup you can undo

`limnium reclaim simulate` is read-only, combining retention preview, cleanup
candidates, tier projection, monthly cost, and a disk-fill forecast. `reclaim
cleanup` writes a sorted plan with a content fingerprint, size, mtime, and
deterministic `plan_id`; `--backup` snapshots the source first. `reclaim execute
--confirm <plan_id>` verifies the plan digest, revalidates every file (regular,
not a symlink, inside the source, unchanged size, mtime, and fingerprint),
moves to Trash by same-volume rename — never deletes — and rolls back completed
moves on failure. `reclaim undo` restores the pre-cleanup vault snapshot. The
same flow runs over daemon IPC and in the GUI with exact-plan-id confirmation.

`limnium space junk` finds cache, temp, logs, stale installers, old large
files, and empty entries under explicit roots only, with deterministic
categories, age gates, bounds, and symlink skipping. `--plan-out` (single root
only) can attach a backup and feeds the same confirmed flow. It is CLI and
daemon IPC only for now; there is no GUI junk screen.

## Duplicates beyond exact hashes

Exact clusters compare the ordered content-defined chunk hashes; near clusters
use Jaccard chunk-set overlap. Perceptual clustering uses pure-Rust 128-bit
aHash+dHash fingerprints over PNG, JPEG, BMP, PNM, WebP, GIF, and TIFF images —
canonicalized across the four 90-degree rotations, with a mean-luma penalty so
inverted images stay distinct — and 128-bit pitch-contour plus loudness-envelope
fingerprints over WAV, MP3, FLAC, Ogg Vorbis, M4A, and AAC audio. Magic bytes
are sniffed first, and audio and image fingerprints never cluster together.
Only exact clusters are auto-selectable under the Trust law; near and
perceptual clusters stay review-only and vault snapshots are never candidates.

## 100k files, measured

The opt-in harness builds a synthetic 100,000-file tree (80,600 text, 15,000
binary, 4,000 large, 400 images) and times release builds. A whole-tree space
scan takes about 1.5 s to JSON and 2.6 s as text; the full exact + near +
perceptual duplicates scan finishes in 34.4 s, and the perceptual image pass
takes under 0.3 s. Budgets are documented; the harness is opt-in, not default
CI.

## Watch for new duplicates

`limnium schedule --duplicates-monitor 1h --duplicates-path ~/Pictures` is
opt-in and off by default. The first successful scan is a silent baseline;
later ticks detect new cluster keys deterministically and raise a
`duplicates_found` alert to the alert center and opt-in webhooks with counts,
reclaimable bytes, and capped keys — never paths. State lands atomically in
`duplicates-monitor.json`; missing or symlinked paths are reported and skipped.
It never deletes.

## Honest gaps

No HEIC/HEIF, AVIF, Ogg Opus, AIFF/CAF/ALAC, palette or planar TIFF, or video
fingerprints yet; animated WebP/GIF hash their first frame only. GPUI 0.2.2 has
no Quick Look panel API, so Open uses the system default app. Move-to-Trash is a
rename into the platform Trash directory (Windows requires `--trash-dir`), not
an OS Trash API wrapper. There are no native notifications, tray icon, or GUI
junk screen yet; alerts land in the app alert center and webhooks. See the
[features page](/features/) for the full surface.
