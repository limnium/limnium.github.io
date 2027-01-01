---
title: "Desktop UX wave: light mode, Finder File Provider, restore to original, Windows toasts"
description: "The Limnium desktop app now follows the system appearance with a WCAG-audited light palette, edits backup exclusions in Settings, exposes snapshots read-only in Finder through an embedded File Provider extension, restores files to their original location, offers an opt-in privileged scan on macOS, and posts native WinRT toasts on Windows — plus single-instance launch, limnium:// deep links, a command palette, a smart junk screen, and menu-bar polish."
author: "Limnium"
date: 2026-12-21
publishedAt: "2026-12-21T21:30:25+08:00"
updatedAt: "2027-01-02T00:38:00+08:00"
subjects:
  - Limnium
  - Desktop app
  - macOS
  - Windows
  - Finder
---

The desktop app gets a full polish wave: light mode that follows your system appearance, backup exclusions you edit in Settings, a read-only Finder File Provider extension, restore to the original location, and an opt-in privileged scan — alongside single-instance launch, `limnium://` deep links, a command palette, a smart junk screen, and menu-bar improvements.

## Light mode and system appearance

Settings → Appearance switches between **System** (default), **Dark**, and **Light**. System follows the OS window appearance live via GPUI's window appearance observation: switching your Mac, Windows PC, or Linux desktop between light and dark re-renders the app immediately, while an explicit Dark or Light choice overrides the OS. The theme is a dynamic dual palette (`Palette::DARK` and `Palette::LIGHT`) behind token accessors, and the contrast audit checks both palettes — text tokens, state colors, gradients, the hero wash, and the sunburst category palette all clear WCAG AA (≥ 4.5:1) on every surface. The choice persists as `appearance` in `app-settings.json`; all screens, the onboarding wizard, modal scrims, and shared widgets render from palette tokens.

## Backup exclusions

Sources can now skip paths and sizes before anything enters a snapshot. Global and per-source rules accept path prefixes and globs (`*.iso`, `node_modules/`, anchored `/build`) plus inclusive minimum and maximum file sizes. For example, to skip disc images and dependency trees and cap the size range:

```sh
limnium schedule --exclude '*.iso' --exclude 'node_modules/' \
  --exclude-min-size 4KB --exclude-max-size 1GB
limnium backup ~/Documents --exclude '*.iso'      # one-shot backup
```

- **CLI:** `limnium schedule --exclude '*.iso' --exclude-min-size 4KB --exclude-max-size 1GB`, `--exclude-file` for one pattern per line, `--exclude-source ~/Pictures` to scope rules to one source, `--clear-exclusions`, and one-shot `limnium backup --exclude*` flags.
- **Daemon IPC:** `ScheduleSet` carries the same rules and `Backup` an optional one-shot set; empty rules serialize away, so pre-existing configs load unchanged.
- **Desktop app:** Settings → Exclusions lets you edit global or per-source rules with inline validation, Apply and Clear buttons, and active rule counts.

Excluded paths never enter new snapshots. Each snapshot records `excluded_files` and `excluded_bytes` (omitted from JSON when zero), so you can confirm what a rule skipped, and the daemon's `snapshot` telemetry event reports the same. Existing snapshots, dedup, retention, verification, and restore behave as before. Staged snapshots stay deterministic: the filtered mirror disables the engine's extended-metadata capture (fresh staged directories cannot reproduce birthtime) while permissions, mtimes, and contents still mirror the source, so the same source and rules produce the same manifest root.

## Finder File Provider extension

The macOS app bundle now ships a read-only Finder File Provider extension: `Contents/PlugIns/LimniumFileProvider.appex`, a non-UI `NSFileProviderReplicatedExtension` compiled from Objective-C by `scripts/package-macos-app.sh` (Apple SDK and clang, no Xcode project). In Finder you see three virtual containers backed by local daemon IPC: `snapshots/` (each snapshot's manifest tree), `latest/`, and `versions/` (per-file revision folders whose inner files fetch that revision's bytes).

It is read-only by construction: items advertise only read capability, create/modify/delete/rename fail with permission errors, the trash container is unsupported, and working-set enumeration is empty so no content index is fed. `release-preflight.sh` and `Limnium --self-test` validate the embedded appex, and CI compiles it with clang on macOS. Signed and notarized Finder verification remains owner-secret-gated; the app-side `NSFileProviderDomain` registration and the Spotlight importer shipped later in the wave (see [One codebase, three desktops](/blog/2026-12-28-desktop-platforms-packages/)), and the WebDAV bridge stays the fallback.

## Restore to original location

When a snapshot records an absolute, traversal-free source path, the restore destination bar and confirmation sheet offer you **Restore to original location**: the snapshot's source directory becomes the restore root, labelled `original location: <path>`, with a warning when the folder no longer exists. Every selected target is validated to stay inside that root — absolute targets and `..` traversal are refused before anything runs — and the flow still goes through the cost preview and the Skip/Overwrite conflict sheet. The same action is also offered from the Timeline snapshot card, version history, and search versions. GPUI 0.2.2 cannot initiate cross-app drags, so the explicit button action is the shipped path; Finder drag-out of restored files comes from the File Provider extension.

## Opt-in privileged scan

When a live scan is denied, the packaged macOS app offers you **Scan as administrator…** — only on an explicit click. The audited Objective-C Authorization Services shim `LimniumPrivilege.dylib` shows the standard administrator prompt, then runs the bundled `limnium space scan --json-out <temp>` helper read-only with an explicit argument vector. The temp report is deleted after reading, credentials are never stored or logged, and the result is marked **ELEVATED SCAN — read-only**. If you decline the prompt (or run a build without the shim), the previous results stay. The CLI gains `space scan --json-out FILE`; non-macOS flows stay `sudo limnium space scan` (Linux) and an Administrator terminal (Windows). No implicit escalation is ever attempted.

## Native Windows toasts and the service dispatcher handshake

Windows notifications now prefer a native WinRT toast (`ToastNotificationManager`, `ToastGeneric` template, AppUserModelID `com.limnium.Limnium`) with XML-escaped title and body, falling back to the notification-area balloon when a toast cannot be shown.

`limniumd --service-run` speaks the Windows Service Control Manager dispatcher handshake (`StartServiceCtrlDispatcherW` → `ServiceMain` → `RegisterServiceCtrlHandlerExW` → `SetServiceStatus`): it reports start-pending, then running once the vault is open and the named-pipe IPC endpoint is live, and stops cleanly on `STOP`/`SHUTDOWN`. Manual `--service-run` outside the SCM still runs in the foreground.

## Desktop polish: single instance, deep links, palette, junk screen, menu bar

- **Single instance:** a per-user lock (`~/.limnium/app.lock`) plus a per-user activation socket ensure a second launch hands off to the running app, which reopens and activates its window, so you never get a duplicate window.
- **`limnium://` deep links:** `limnium://open/<screen>` (or `limnium://<screen>`) navigates to Overview, Timeline, Explore, Restore, Review, Costs, Policy, or Settings; `limnium://backup` triggers a manual backup; `limnium://pause` and `limnium://resume` toggle scheduled snapshots. Unknown links show an "Unsupported Limnium link" toast and never act.
- **Command palette and About:** `⌘K` (or `Ctrl+K`) opens a filterable palette over the eight screens, Back Up Now, Pause/Resume, and Check for Updates, with arrow-key selection, Enter to run, and Esc to dismiss. Settings adds an About card with version, license, and website/source/release links.
- **Smart junk screen:** Review → Smart junk & old large files scans over daemon `space junk` IPC — cache, temp, logs, stale installers, old large files, and empty files/directories under an explicit root with a folder picker — and feeds the existing exact-plan-id confirmed cleanup/undo flow.
- **Menu bar and startup:** the macOS menu-bar extra now uses template SF Symbols (`drop.fill`, `arrow.triangle.2.circlepath`, `pause.circle.fill`, `exclamationmark.triangle.fill`, `wifi.slash`) and gains **Pause for 1 hour**, **Pause until tomorrow**, and **Quit Limnium**. Timed pauses (`limnium schedule --pause-for 30m|2h|1d`) persist a deadline in `daemon.json` and resume automatically. Settings → Startup & window lets you set launch at login and menu-bar-only mode; Settings → Background protection installs the per-user daemon service in-app through the shared service module; Dock/Finder activation reopens a closed window.

## Verification

Everything above passes the full CI matrix — formatting, clippy on macOS, Linux, and Windows, the core/CLI/app test suites, MSRV 1.91, `cargo-deny`, and the unsigned macOS/Linux/Windows packaging dry-runs — plus new unit and integration tests for WCAG AA contrast on both palettes, appearance resolution and persistence, exclusion matching, validation and staged snapshots (byte-exact restores, skipped counts, deterministic manifest roots), File Provider compilation and self-test checks, original-location path safety, the privilege shim build, and the Windows toast XML.

To try the wave, install the 0.1.0 desktop app from the [download page](/download/) or build it from source; report bugs and requests in the [product repository](https://github.com/limnium/limnium/issues).
