---
title: "One codebase, three desktops: Linux CI, the Windows app, trays, notifications, packages"
description: "Limnium's GPUI desktop app reached macOS, Linux, and Windows from one source tree: a blocking Linux desktop CI gate, a Win32 app over named-pipe daemon IPC, notification-area and StatusNotifierItem trays beside the macOS menu-bar extra, native notifications on all three desktops, Quick Look, app-side Finder domain registration and a metadata-only Spotlight importer, and deterministic packages with SBOM and build provenance."
author: "Limnium"
date: 2026-12-28
publishedAt: "2026-12-28T05:37:08+08:00"
updatedAt: "2027-01-02T00:38:00+08:00"
subjects:
  - Limnium
  - Desktop app
  - Platforms
  - Release engineering
---

The 0.1.0 release ships a desktop application for macOS, Linux, and Windows from
one source tree, built on GPUI 0.2.2. That sentence was false at the start of
the December wave: the app was macOS-first, Linux was unbuilt, Windows had no
app at all, and only one platform had a tray or a native notification. This page
tells how the other two platforms arrived, what you get on each of them, and
how the packages are produced.

Two site posts are folded into this page, and each former URL redirects to its
entry at the end. The platform work that rode along in other posts is covered
here too and cross-linked where it belongs elsewhere. The desktop UX wave — light
mode, backup exclusions, the read-only Finder File Provider extension,
restore-to-original, the opt-in privileged scan, and the Windows toast and
service-dispatcher handshake — is told in the standalone
[desktop UX wave](/blog/2026-12-21-desktop-ux-light-mode-finder-provider/) post,
which this page does not repeat. Evidence lives in the
[0.1.0 release notes](https://github.com/limnium/limnium/releases/tag/v0.1.0),
the [release guide](https://github.com/limnium/limnium/blob/main/docs/release.md),
and the
[compare view, wave 5 → v0.1.0](https://github.com/limnium/limnium/compare/af59d0d...v0.1.0).

## Linux stops being a promise

The GPUI desktop app was macOS-first. The Linux build shares the same source,
with the macOS-only assumptions — Sparkle probing, `Info.plist` self-test
checks, Cmd-Q — gated per platform, and renders through Vulkan on Wayland or
X11. The structural change is the gate: a dedicated job runs clippy, the tests,
and a full `limnium-app` build on Ubuntu 22.04, blocking, alongside macOS app CI,
so Linux breakage stops a pull request instead of shipping
([#125](https://github.com/limnium/limnium/pull/125)). On Linux you need the
documented runtime libraries.

## The Windows app arrives

`limnium-app` builds on Windows with GPUI 0.2.2's Win32/DirectX backend and the
MSVC toolchain, and a `windows-latest` CI job runs the same clippy, test, and
build gate as macOS
([#143](https://github.com/limnium/limnium/pull/143)). The app is a daemon
client over the Windows named pipe (`\\.\pipe\limnium-<vault-hash>`) for every
app method, using the same IPC call path as the CLI, and switches to the
offline state when the daemon is unreachable.

The service side arrived in the same stretch: `limniumd --service-run` speaks the
Windows Service Control Manager dispatcher handshake
(`StartServiceCtrlDispatcherW` → `ServiceMain` → `RegisterServiceCtrlHandlerExW`
→ `SetServiceStatus`), reporting start-pending, then running once the vault is
open and the named-pipe IPC endpoint is live, and stopping cleanly on
`STOP`/`SHUTDOWN`. Manual `--service-run` outside the SCM still runs in the
foreground.

## Trays: three platforms, three mechanisms

The macOS menu-bar extra shipped first
([#136](https://github.com/limnium/limnium/pull/136)).
`packaging/macos/status/LimniumStatus.m` compiles to
`Contents/Frameworks/LimniumStatus.dylib` and owns one `NSStatusItem`: a state
title (protected, delayed, at risk, paused, backing up, offline), a status line,
**Open Limnium**, **Back Up Now**, a **Pause**/**Resume** toggle, and a live
progress line (`Backing up · N / M files`). Menu clicks queue action codes polled
once a second; a persisted `menu_bar_status` preference (default on) and a
Settings → Alerts toggle let you control the item. A later polish pass moved the icons
to template SF Symbols and added **Pause for 1 hour**, **Pause until tomorrow**,
and **Quit Limnium**, with timed pauses (`limnium schedule --pause-for
30m|2h|1d`) persisting a deadline in `daemon.json` and resuming automatically.

Pause is daemon state, not window state: `limnium schedule --pause` / `--resume`
(with `--daemon` parity) persist `paused` in `daemon.json`. Due scheduled cycles
and continuous-sync triggers are skipped, while manual backups — `limnium
backup`, `Request::Backup`, the menu-bar **Back Up Now** — still run. Status
reports `schedule_paused` with `paused.reason = "user"`. The same controls work
from the tray or your terminal:

```sh
limnium schedule --pause-for 30m    # timed pause; resumes automatically
limnium schedule --pause            # pause until you resume
limnium status                      # reports schedule_paused and its reason
```

On Linux the app serves its tray directly over the session D-Bus with a pure-Rust
`org.kde.StatusNotifierItem` + `com.canonical.dbusmenu` service (`zbus` 5 on a
background thread; no C dependency and no GPUI tray API). With a session bus and
an SNI host — KDE Plasma, the XFCE panel, the GNOME AppIndicator extension,
waybar — the menu offers you Open Limnium, Back Up Now, Pause/Resume, a status
line, and live backup progress. With no bus or no host it is a graceful no-op:
Settings tells you what is missing, and you can still use the in-app status bar
plus `limnium schedule --pause` / `--resume`.

On Windows the app serves a native Win32 notification-area tray:
`Shell_NotifyIconW`, a hidden message window, and `TrackPopupMenu` behind one
audited `unsafe` module, with the same menu and live progress, the icon re-added
after Explorer restarts via `TaskbarCreated`. Without the Explorer shell taskbar
the tray is a graceful no-op.

## Notifications: from macOS-only to all three desktops

The daemon already records real alerts in the in-app alert center:
`snapshot_success`, `snapshot_failure`, `at_risk`, `low_space`,
`audit_anomaly`, and `duplicates_found` from the opt-in duplicates monitor. The
first native step mirrored them on macOS
([#135](https://github.com/limnium/limnium/pull/135)): the packaged app polls
every 15 s, baselines alerts present at startup so history is never replayed,
identifies each alert by timestamp, kind, and message hash, and posts each new
one once — at most the newest three per poll, with 200 identities remembered.
Offline sample data never posts.

GPUI 0.2.2 has no notification API, so delivery uses the audited shim pattern:
`packaging/macos/notify/LimniumNotify.m` wraps `UNUserNotificationCenter` (with an
`NSUserNotificationCenter` fallback) behind a small C ABI and compiles to
`Contents/Frameworks/LimniumNotify.dylib`. A foreground delegate shows banners
while Limnium is frontmost; unbundled processes report unavailable. Settings →
Alerts holds the persisted `native_notifications` toggle (default on) and a
**Send Test Notification** button, so you can check delivery on your machine;
re-enabling asks macOS again and re-baselines.

Native alerts then reached the other two desktops
([#147](https://github.com/limnium/limnium/pull/147)): Linux via
`org.freedesktop.Notifications` on the session D-Bus, and Windows through
notification-area balloons. Alert webhooks accepted `https://` over the
in-process TLS client in the same release, and Linux releases could include an
optional AppImage built with `appimagetool`. Windows was then upgraded to prefer
a native WinRT toast — `ToastNotificationManager`, the `ToastGeneric` template,
AppUserModelID `com.limnium.Limnium`, XML-escaped title and body — falling back
to the balloon when a toast cannot be shown
([#170](https://github.com/limnium/limnium/pull/170)).

`scripts/package-macos-app.sh` compiles the macOS shims for the app's host or
universal architecture slices, embeds them in `Contents/Frameworks/`, and signs
every Mach-O inside-out with Hardened Runtime. `release-preflight.sh` requires
the dylibs, `Limnium --self-test` checks they are present and non-empty, and CI
compiles the shims. Unit tests cover the pure payload, dedup, baseline, display,
and preference helpers; live banners and menu clicks remain a manual checklist
item.

## Quick Look

macOS live-disk rows (top directories, largest files) and live duplicate member
rows open a Quick Look panel through the audited `LimniumQuickLook.dylib` shim —
`QLPreviewView` in an `NSPanel`, main-thread marshalled, with no `qlmanage`
subprocess. Unbundled dev builds and non-macOS platforms toast that Quick Look is
unavailable; you can still use Reveal and Open.

## Finder and Spotlight: two read-only extensions

The app bundle ships a read-only Finder File Provider extension,
`Contents/PlugIns/LimniumFileProvider.appex`, exposing `snapshots/`, `latest/`,
and `versions/` over local daemon IPC; the
[desktop UX wave](/blog/2026-12-21-desktop-ux-light-mode-finder-provider/) post
covers it in detail. Two later pieces completed the picture.

**App-side domain registration**
([#181](https://github.com/limnium/limnium/pull/181)). The app now ships
`Contents/Frameworks/LimniumFileProviderDomain.dylib`, an audited Objective-C
shim over `NSFileProviderManager` (`getDomainsWithCompletionHandler:`,
`addDomain:completionHandler:`, `removeDomain:completionHandler:`), loaded at
runtime behind the same `dlopen` pattern as the other native shims. Settings →
**Finder integration** shows the live domain status and offers **Enable Finder
browsing**, **Disable Finder browsing**, and **Refresh**, with idempotent,
five-second-bounded add and remove calls. Registering the
`com.limnium.Limnium.FileProvider` domain is what lets you browse snapshots in
Finder through the read-only extension when a signed, notarized Limnium.app is
installed. The
packaging script builds and signs the dylib, `release-preflight.sh` checks it is
present, universal, and FileProvider-linked, `Limnium --self-test` checks its
presence, and CI compiles the shim.

**A metadata-only Spotlight importer**
([#180](https://github.com/limnium/limnium/pull/180)). The bundle also embeds
`Contents/PlugIns/LimniumSpotlight.appex` — a read-only Spotlight Import
extension (`CSImportExtension`, `com.apple.spotlight.import`, compiled from
Objective-C with the macOS SDK). The main app's `Info.plist` exports
`org.limnium.snapshot-manifest` for `.lim` snapshot manifests, so Spotlight asks
the extension about each manifest. It reads `<vault>/catalog.json` for sequence,
source, tag, counts, and dates, sets deterministic title, description, keywords,
and dates, and builds a bounded `textContent` from the metadata block plus
`<path>\t<size>` rows fetched over the vault daemon's `restore-listing` IPC — a
3-second timeout, catalog-only fallback when the daemon is unavailable, and a
512 KiB / 20,000-row cap with a fixed truncation marker. It never opens slab
files or file payloads, never mutates, and never spawns subprocesses; non-snapshot
URLs are left untouched. `release-preflight.sh` and `Limnium --self-test` validate
the appex and the exported UTI, and CI compiles it with clang. Spotlight
indexes your vault only where Spotlight indexes the directory — hidden
directories such as `~/.limnium` are not indexed.

## Packages, and what a signed release still waits on

The release workflow attaches artifacts you can download for all three
platforms:

- **macOS 14+**: the universal `Limnium.app` DMG through the signing,
  notarization, and stapling pipeline, with a preflight audit, `SHA256SUMS`, an
  SBOM, Homebrew templates, and an embedded Sparkle 2.11.0 updater with an
  appcast feed.
- **Linux x86_64 and aarch64**: a deterministic tarball containing `limnium`,
  `limniumd`, the GPUI app when built, docs, a sample systemd user unit, and
  inner `SHA256SUMS`, plus an optional `.deb`, an optional `.rpm`, and the
  optional AppImage. Timestamps, ordering, modes, and gzip are pinned with
  `SOURCE_DATE_EPOCH`.
- **Windows x86_64**: a deterministic zip with `limnium.exe`, `limniumd.exe`, and
  `limnium-app.exe`, README, and inner `SHA256SUMS`, with an optional WiX MSI
  (Program Files install, built when `candle.exe`/`light.exe` are available) and
  `SHA256SUMS-windows`.

Linux and Windows artifacts are unsigned; integrity comes from
`SHA256SUMS-linux` / `SHA256SUMS-windows` and the GitHub Actions build
provenance. A no-secret cross-platform dry run packages, checksums, unpacks, and
smoke-tests the Linux and Windows artifacts on pull requests without publishing.
Interface catalogs cover 11 locales for the app, the CLI, and the site.

The honest boundary is unchanged and worth repeating: a signed, notarized release
needs owner-provided Developer ID, notary, and Sparkle secrets, so the 0.1.0 DMG
is ad-hoc signed and the download page points you at the releases page rather
than inventing a version. What 0.1.0 shipped, and how to verify it, is in
[Limnium 0.1.0: recovery kits, bootable media, WORM holds and a signed catalog
anchor](/blog/2026-12-28-limnium-0-1-0-recovery-integrity/).

## Limitations

- macOS Developer ID signing and notarization wait on owner-provided secrets;
  until they are configured, Gatekeeper needs right-click to Open on first
  launch.
- Linux and Windows artifacts are unsigned by a platform certificate; their
  integrity record is `SHA256SUMS` plus GitHub Actions build provenance.
- Live OS banners, menu clicks, Quick Look panels, Finder domains, and real
  Spotlight indexing remain manual checklist items rather than automated tests.
- Linux needs the documented runtime libraries; the optional `.deb`, `.rpm`,
  AppImage, and WiX MSI are built only when their tools are available.
- Spotlight indexes only where Spotlight indexes the vault, and hidden
  directories such as `~/.limnium` are not indexed.

## The posts folded into this page

- <span id="macos-notifications"></span>**Native macOS notifications and a
  menu-bar extra: alerts, progress, and pause/resume at a glance** — 2026-12-19 —
  `LimniumNotify.dylib`, `LimniumStatus.dylib`, alert baselining and dedup, and
  pause as daemon state.
- <span id="windows-app"></span>**Windows app, tray, and installers, pure-Rust
  SFTP, and full image, audio, and video dedup** — 2026-12-19 — the Windows
  desktop app over named-pipe IPC, the Win32 tray, the Windows zip, WiX MSI, and
  Linux RPM packaging. Its pure-Rust SFTP provider is in
  [Every provider in pure Rust](/blog/2026-12-28-providers-pure-rust-transports/),
  and its perceptual coverage — image sequences, palette TIFF, HEVC, VP9, and
  H.264 — is in
  [Space, duplicates and safe cleanup](/blog/2026-12-28-space-duplicates-cleanup/).
