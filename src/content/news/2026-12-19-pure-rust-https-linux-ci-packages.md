---
title: "Pure-Rust HTTPS, Linux desktop CI, and cross-platform packages"
description: "Limnium's S3 and WebDAV providers now speak HTTPS in-process over rustls with a pure-Rust crypto provider and Mozilla roots. The Linux GPUI app build is a blocking CI gate, and the release workflow packages Linux tarball/.deb and a Windows CLI/daemon zip alongside the signed macOS DMG pipeline."
author: "Limnium"
date: 2026-12-19
subjects:
  - Limnium
  - HTTPS
  - Linux
  - Release engineering
---

Two questions decide whether a backup tool can be used in earnest: can it talk
to your storage without a C crypto stack, and does it run on the machines you
own? This round answers both: HTTPS for providers runs in-process in pure Rust,
the Linux desktop app build is a blocking CI gate, and the release workflow
produces Linux and Windows packages alongside the macOS pipeline.

## HTTPS without C crypto

S3-compatible and WebDAV endpoints accept both `http://` and `https://`. HTTPS
runs in-process over rustls 0.23 with the pure-Rust RustCrypto crypto provider
(`rustls-rustcrypto`) and the bundled Mozilla root store (`webpki-roots`, pinned
at 0.26.7). There is no `aws-lc-rs`, `ring`, `openssl`, or `native-tls` in the
core/CLI dependency tree, and no subprocess fallback.

Server certificates are verified against the Mozilla roots, with the endpoint
host used for SNI and hostname or IP verification; invalid server names are
rejected at configuration time. There is no skip-verify switch, and a failed
TLS handshake — unknown issuer, wrong host, expired certificate — is reported
as a transport error and not retried. Private or enterprise CA root stores are
not configurable in this pass; use `http://` to a local TLS-terminating proxy
when a private CA is required. Plain `http://` stays supported for local
proxies, gateways, and private networks.

The same stream layer carries every method: SigV4-signed S3 list, put, ranged
get, head, delete, and archive restore, and WebDAV PUT, GET, HEAD, PROPFIND,
MKCOL, and DELETE. Local TLS mock servers in the test suite reuse the S3 and
WebDAV mocks with a static test CA and leaf certificate, covering untrusted-CA
rejection and the full method surface over HTTPS. The opt-in AI endpoint follows
the same rules: loopback `http://` for local model servers, validated `https://`
for remote gateways, and an explicit `--allow-insecure-http` opt-in for a
trusted LAN host.

## Linux desktop CI

The GPUI desktop app was macOS-first. The Linux build shares the same source
with macOS-only assumptions (Sparkle probing, Info.plist self-test checks,
cmd-Q) gated per platform; it renders through Vulkan on Wayland or X11. A
dedicated Linux job runs clippy, tests, and a full `limnium-app` build on Ubuntu
22.04 — now a blocking gate alongside macOS app CI, so Linux breakage stops a
pull request.

## Packages for every platform

The release workflow now attaches artifacts for all three platforms:

- **macOS 14+**: the universal `Limnium.app` DMG through the signing,
  notarization, and stapling pipeline, with a preflight audit, `SHA256SUMS`, an
  SBOM, Homebrew templates, and an embedded Sparkle 2.11.0 updater with an
  appcast feed. A signed release requires the owner-provided Developer ID,
  notary, and Sparkle secrets; until those are provisioned, the download page
  honestly points at the releases page instead of inventing a version.
- **Linux x86_64 and aarch64**: a deterministic tarball containing `limnium`,
  `limniumd`, the GPUI app when built, docs, a sample systemd user unit, and
  inner `SHA256SUMS`, plus an optional `.deb`. Timestamps, ordering, modes, and
  gzip are pinned with `SOURCE_DATE_EPOCH`.
- **Windows x86_64**: a deterministic zip with `limnium.exe`, `limniumd.exe`,
  README, and inner `SHA256SUMS`, supporting named-pipe IPC and the Service
  Control Manager installer.

Linux and Windows artifacts are unsigned; integrity comes from
`SHA256SUMS-linux` / `SHA256SUMS-windows` and the GitHub Actions build
provenance. A no-secret cross-platform dry run packages, checksums, unpacks, and
smoke-tests the Linux and Windows artifacts on pull requests without publishing.

## Honest gaps

No Windows desktop app exists under the pinned GPUI 0.2.2; CLI and daemon are
the Windows surface. GPUI 0.2.2 exposes no tray or menu-bar-extra API and no
native notification API, so no tray icon or native notifications; alerts are
the app alert center plus opt-in webhooks (currently plain `http://`; terminate
TLS at a local relay). Private CA root
stores are not configurable for in-process TLS. The Linux app needs its
documented runtime libraries. SFTP/SSH and OAuth cloud backends remain
unimplemented.
Interface catalogs cover 11 locales for the app, CLI, and site. Downloads and
the full artifact table are on the [download page](/download/).
