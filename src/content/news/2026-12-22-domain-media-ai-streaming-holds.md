---
title: "Finder domain registration, bootable recovery media, AI streaming everywhere, and legal-hold management"
description: "Limnium adds the app-side NSFileProviderDomain registration and Settings → Finder integration card, a bootable recovery media writer (limnium recovery media: plan, confirm, write, verify, optional kit) in CLI and desktop app, streaming AI Q&A across daemon IPC and the GUI (with streamed tool-call loops), policy bandwidth burst_bytes, and a desktop legal-holds panel."
author: "Limnium"
date: 2026-12-22
subjects:
  - Limnium
  - macOS
  - Recovery
  - AI assistant
  - Policy
---

## Finder integration: app-side File Provider domain registration

The macOS app now ships `Contents/Frameworks/LimniumFileProviderDomain.dylib`, an audited Objective-C shim over `NSFileProviderManager` (`getDomainsWithCompletionHandler:`, `addDomain:completionHandler:`, `removeDomain:completionHandler:`), loaded at runtime behind the same `dlopen` pattern as the other native shims. Settings → **Finder integration** shows the live domain status and offers **Enable Finder browsing**, **Disable Finder browsing**, and **Refresh**; the add/remove calls are idempotent and bounded by a 5-second timeout.

Registering the `com.limnium.Limnium.FileProvider` domain lets a signed, notarized Limnium.app surface Limnium snapshots in Finder through the read-only `LimniumFileProvider.appex` extension. `scripts/package-macos-app.sh` builds and signs the dylib, `scripts/release-preflight.sh` checks it is present, universal, and FileProvider-linked, `Limnium --self-test` checks its presence, and CI compiles the shim. Only the signed/notarized end-to-end Finder verification remains owner-secret-gated.

## Bootable recovery media writer

`limnium recovery media --image <INSTALLER.iso> --device <PATH> [--kit-to <DIR>] [--confirm <PLAN_ID>] [--no-verify] [--bin-dir <DIR>] [--json]` writes a user-supplied OS installer image to a target and optionally adds the recovery kit:

- The plan is read-only: it streams the image for its SHA-256 and size, classifies the target (regular file, or a Unix block device such as `/dev/rdiskN` or `/dev/sdX`), probes capacity (refusing an image that cannot fit), validates an optional kit directory, and returns a deterministic plan id over the canonical target, image hash, and kit target.
- Writing requires the exact `--confirm <plan_id>`; a mismatch or missing confirmation returns `PolicyRefused` before the target is opened. The image is streamed in 4 MiB chunks, `sync_all`ed, and read back to verify its SHA-256 (skippable with `--no-verify`). Block devices are opened read+write with `O_EXCL` — a mounted or busy device fails with an unmount message. With `--kit-to`, the self-contained recovery kit is written under `<kit-to>/limnium-recovery/` with the existing bundle writer and verified.
- Raw block-device writing is Unix-only; regular-file image targets work on macOS, Linux, and Windows (use an image file or OS imaging tools on Windows).
- The desktop app adds Settings → **Bootable recovery media**: image/device/kit fields, **Plan media**, a destructive warning, a verify toggle, and **Write media** gated on typing the exact plan id. `--daemon recovery media` maps the same plan and write requests over daemon IPC.

## AI streaming everywhere

- **Streamed tool-call loops:** `--stream` now works together with `--tools`. The SSE accumulator parses `choices[0].delta.tool_calls` (index-keyed id, name, and argument-fragment accumulation), forwards content deltas, executes the read-only metadata tools, and continues the bounded loop until a final streamed answer — with the same 4-per-response / 8-per-call caps and `max_requests_per_call` budget.
- **Streaming over daemon IPC:** `Request::AiAsk` gains a serde-defaulted `stream` field. With `stream: true` the daemon writes newline-delimited `{"ok":true,"delta":"…"}` frames followed by one final `{"ok":true,"result":…}` (or error) frame, releasing all daemon and vault locks before the model call. A new `ipc::call_streaming` client backs `limnium --daemon ai ask --stream` and `--daemon ai chat --stream`.
- **Desktop Q&A streaming:** live asks in Settings → AI assistant stream their partial answer into the panel (generation-gated, bounded to 4,000 characters on screen) and apply the final report, history, tool trace, and usage/cost as before. Dry runs remain previews, and usage/cost stay unset when a streaming endpoint reports none.

## Policy and legal-hold management

- **`bandwidth.burst_bytes`:** the policy bandwidth section now carries the token-bucket burst size (validated > 0, omitted from JSON when unset, legacy policy files load unchanged), migrated from legacy `daemon.json limits.burst_bytes` and applied back to daemon limits by `policy apply` (preserving the existing value when unset).
- **Policy screen → Legal holds:** the desktop Policy screen lists current legal holds as sorted chips, shows the latest anomaly summary (incidents, severity, recommended sequence), and pins or releases holds through the existing `holds`/`holds-set` IPC with an optional dry-run preview and refresh. The CLI twins remain `limnium hold list|add|remove`.

## Verification

Everything passes the full CI matrix — formatting, clippy on macOS/Linux/Windows, core/CLI/app test suites, MSRV 1.85, cargo-deny, and the unsigned macOS/Linux/Windows packaging dry-runs — plus new tests for the File Provider domain shim/loader/self-test fixtures, recovery media plan/confirm/write/verify/kit flows (temp regular files only), streamed tool-call loops and IPC streaming frames, GUI stream buffers, policy `burst_bytes` migration/apply, and the legal-holds UI helpers.
