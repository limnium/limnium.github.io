---
title: "Windows app, tray, and installers, pure-Rust SFTP, and full image, audio, and video dedup"
description: "Limnium's GPUI desktop app now builds and runs on Windows with named-pipe daemon IPC and a native notification-area tray, alongside limnium-app.exe in the Windows zip, an optional WiX MSI, Linux RPM packages, a pure-Rust SSH-2 + SFTP v3 provider, and perceptual dedup for HEVC/VP9/H.264 video, HEIC/HEIF/AVIF image sequences, and palette TIFF."
author: "Limnium"
date: 2026-12-19
subjects:
  - Limnium
  - Platforms
  - Providers
  - Deduplication
  - Video
---

This round brings the desktop app to Windows, adds a pure-Rust SFTP provider, and closes the remaining perceptual dedup gaps across modern images and video.

## Windows desktop app, tray, and installers

`limnium-app` now builds on Windows with GPUI 0.2.2's Win32/DirectX backend and the MSVC toolchain, and a `windows-latest` CI job runs the same clippy, test, and build gate as macOS. The app is a daemon client over the Windows named pipe (`\\.\pipe\limnium-<vault-hash>`) for every app method, using the same IPC call path as the CLI, and falls back to the offline state when the daemon is unreachable.

On Windows the app also serves a native Win32 notification-area tray: `Shell_NotifyIconW`, a hidden message window, and `TrackPopupMenu` behind one audited `unsafe` module. The menu offers Open Limnium (restores and foregrounds the window), Back Up Now, Pause/Resume, a status line, and live backup progress; the icon is re-added after Explorer restarts via `TaskbarCreated`. Without the Explorer shell taskbar the tray is a graceful no-op and the in-app status bar plus `limnium schedule --pause` / `--resume` remain.

Releases attach a deterministic Windows zip containing `limnium.exe`, `limniumd.exe`, and `limnium-app.exe` plus README and inner `SHA256SUMS`, with an optional WiX MSI (Program Files install, built when `candle.exe`/`light.exe` are available) and `SHA256SUMS-windows`. Linux gains optional `.rpm` packaging alongside the tarball, `.deb`, and sample systemd user unit, with the pure-Rust StatusNotifierItem tray from the previous round. Linux and Windows artifacts remain unsigned.

## Pure-Rust SFTP provider

An SFTP server (OpenSSH `internal-sftp`, a NAS, or a self-hosted host) is now a first-class provider endpoint through a self-contained pure-Rust SSH-2 + SFTP v3 client — no C or assembly crypto, no subprocesses. It negotiates curve25519-sha256 key exchange, `ssh-ed25519` host keys, `aes128-ctr` with `hmac-sha2-256`, and password or Ed25519 publickey auth (OpenSSH keys, optional passphrase). Host-key verification is fail closed: a configured SHA256 fingerprint and/or known_hosts reference must verify, alongside the server signature; there is no trust-on-first-use mode. Credentials stay env:/file: references and redacted in output.

The SFTP v3 layer supports CRUD, ranged reads and writes in 32 KiB chunks, deterministic listings, rename, and mkdir, and plugs into the same provider routing, placement, sync, cost preview, bootstrap/test probes, and ranged restore path as S3 and WebDAV. Object Lock/WORM is refused with `PolicyRefused` because SFTP v3 has no Object Lock API. The CLI (`provider add/setup/test/bootstrap/sync`) and GUI Provider setup support it. The SSH subset is deliberate: no RSA/ECDSA keys, OpenSSH certificates, ssh-agent, ProxyJump, keyboard-interactive, hashed known_hosts, or AEAD ciphers.

## Full perceptual image, audio, and video coverage

Perceptual dedup now covers HEIC/HEIF/AVIF image sequences (`avis`, `heics`) by hashing the first decoded sequence frame; 8-bit palette TIFF (classic or BigTIFF strips, Deflate/PackBits/LZW/uncompressed, Predictor 1/2); and the first keyframe of HEVC, VP9, and H.264 video in ISOBMFF (MP4/MOV) and Matroska/WebM, joining AV1. HEVC decodes through `heifer-hevc-dec`, VP9 through `vp9dec`, and H.264 through `rusty_h264-decoder` — all pure Rust under the shared 64 MiB file / 16M pixel cap. Image, audio, and video fingerprints never cluster together.

## Honest residuals

Still out of scope: ADPCM in AIFF/AIFC; TIFF palette images with tiles or non-8-bit depths; H.264 VUI colour metadata (treated as limited-range BT.601); and a dedicated VP9-in-ISOBMFF fixture. Animated WebP/GIF hash their first frame only. Native OS notifications remain macOS-only; the Windows tray needs the Explorer shell taskbar and the Linux tray needs a session bus and host. Finder File Provider and Spotlight importer extensions remain roadmap items. See the [features page](/features/) and the [docs](/docs/) for the full list.
