---
title: "OAuth cloud providers, Quick Look, native Trash, and HEIC/AVIF/AV1 dedup"
description: "Limnium adds OAuth2 storage providers for Dropbox, Google Drive, and OneDrive, macOS Quick Look preview and OS-native Trash, scan privilege hints, and perceptual dedup for HEIC/HEIF, AVIF, and AV1 video keyframes. SFTP stays blocked by the pure-Rust crypto rules; remaining video and audio gaps are documented."
author: "Limnium"
date: 2026-12-19
subjects:
  - Limnium
  - Providers
  - Deduplication
  - macOS
---

Three fronts moved in this round: consumer cloud storage joins the provider
layer, the desktop app gets native platform polish, and perceptual duplicate
detection learns modern photo and video formats.

## Dropbox, Google Drive, and OneDrive over OAuth2

Dropbox, Google Drive, and OneDrive are now opt-in storage providers alongside
S3-compatible buckets and WebDAV. Each speaks its HTTPS REST API over the
existing pure-Rust HTTP/1.1 client — no C, no subprocesses — and plugs into
routing, placement, `provider sync`, cost preview, the usage ledger, and ranged
restore.

`limnium provider oauth <provider>` runs a device-code flow (RFC 8628, the
default for Google Drive and OneDrive) or a loopback authorization-code flow
with PKCE S256 on `127.0.0.1:0` (required for Dropbox, available for all three).
Token files are written atomically with `0600` permissions, and
`providers.json` stores only a `file:PATH` token reference plus an optional
`env:`/`file:` client-secret reference; raw tokens are rejected. Tokens refresh
proactively within 60 seconds of expiry, refresh once and retry on a 401, write
rotated tokens back, and stay redacted in logs and errors. Backends cover
listing, put, ranged get, delete, bootstrap folder creation, session and
resumable uploads, cloud sync/resume/restore, and a write-probe test. None of
the three consumer APIs exposes Object Lock, so WORM-eligible sync or placement
refuses with `PolicyRefused`.

SFTP/SSH remains unimplemented, and the reason is concrete dependency
evidence: `russh` 0.63.1 (MSRV 1.85) will not compile without `ring` or
`aws-lc-rs`, both of which bring C or assembly crypto; `russh` 0.66.2 raises
MSRV to 1.89; `russh-sftp` builds on `russh`; `ssh2` links libssh2; and the
`openssh` crate shells out to `ssh`. No SFTP code or dependency was added.

## Quick Look, native Trash, and privilege hints

macOS live-disk rows (top directories, largest files) and live duplicate member
rows now open a Quick Look panel through the audited `LimniumQuickLook.dylib`
shim (`QLPreviewView` in an `NSPanel`, main-thread marshalled; no `qlmanage`
subprocess). Unbundled dev builds and non-macOS platforms toast that Quick Look
is unavailable and keep Reveal and Open.

Confirmed cleanup moves files to the OS-native Trash: `LimniumTrash.dylib` on
macOS (`NSFileManager` Trash with Finder Put Back) and the freedesktop.org
Trash specification on Linux (`.trashinfo` plus topdir fallback), with a
same-volume rename fallback and an explicit `--trash-dir`; reports record
actual destinations. Permission-denied scan errors in `space scan` and
`space junk` carry a deterministic `privilege_hint` suggesting `sudo` or
Administrator, and no escalation is attempted.

## HEIC/HEIF, AVIF, and AV1 video

HEIC/HEIF and AVIF stills, plus the first keyframe of AV1 video in MP4/MOV,
now get perceptual aHash + dHash fingerprints alongside the existing image and
audio formats. Decoding goes through `heifer` 0.10.1 and `heifer-av1-dec`
0.10.1: pure Rust, MSRV 1.85, no C, no dav1d, single-threaded, bounded by a
64 MiB file and 16M pixel cap. Container crop, rotation, and mirroring are
applied, non-AV1 video tracks are skipped silently, and video fingerprints
never cluster with image or audio ones.

## Honest gaps

Still out of scope: HEVC, H.264, and VP9 video; AV1 in Matroska/WebM; AVIF/HEIC
image sequences; Ogg Opus, AIFF/CAF/ALAC audio; and palette/planar TIFF
layouts. Windows native `IFileOperation` Trash (use `--trash-dir`),
Linux/Windows tray extras, and Finder File Provider / Spotlight importer
extensions remain tracked. Full details are on the [features page](/features/)
and in the [docs](/docs/).
