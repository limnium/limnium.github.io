---
title: "Native macOS notifications and a menu-bar extra: alerts, progress, and pause/resume at a glance"
description: "Limnium now posts native macOS notifications for new daemon alerts and adds a macOS menu-bar extra with status, live progress, Open Limnium, Back Up Now, and Pause/Resume. Both ship through audited Objective-C shims under GPUI 0.2.2; Linux and Windows keep in-app alerts, webhooks, and the CLI."
author: "Limnium"
date: 2026-12-19
subjects:
  - Limnium
  - Notifications
  - macOS
  - Menu bar
---

A backup that cannot tell you when something went wrong is only half a backup.
Two macOS-first additions close that loop: native notifications for new daemon
alerts, and a menu-bar extra with status, progress, and the everyday actions
one click away.

## Native alert notifications

The daemon already records real alerts in the in-app alert center:
`snapshot_success`, `snapshot_failure`, `at_risk`, `low_space`,
`audit_anomaly`, and `duplicates_found` from the opt-in duplicates monitor.
The packaged macOS app mirrors each new alert as a macOS notification. It polls
every 15 s, baselines alerts present at startup so history is never replayed,
identifies each alert by timestamp, kind, and message hash, and posts each new
one once — at most the newest three per poll, 200 identities remembered.
Offline sample data never posts.

GPUI 0.2.2 has no notification API, so delivery uses the same audited shim
pattern as Sparkle: `packaging/macos/notify/LimniumNotify.m` wraps
`UNUserNotificationCenter` (with an `NSUserNotificationCenter` fallback) behind
a small C ABI and compiles to `Contents/Frameworks/LimniumNotify.dylib`. A
foreground delegate shows banners while Limnium is frontmost; unbundled
processes report unavailable. Settings → Alerts has the persisted
`native_notifications` toggle (default on) and a Send Test Notification
button; re-enabling asks macOS again and re-baselines.

## The menu-bar extra

`packaging/macos/status/LimniumStatus.m` compiles to
`Contents/Frameworks/LimniumStatus.dylib` and owns one `NSStatusItem`: a state
title (protected, delayed, at risk, paused, backing up, offline), a status
line, **Open Limnium**, **Back Up Now**, a **Pause**/**Resume** toggle, and a
live progress line (`Backing up · N / M files`). Menu clicks queue action
codes polled once a second; a persisted `menu_bar_status` preference (default
on) and a Settings → Alerts toggle control the item.

Pause is daemon state: `limnium schedule --pause` / `--resume` (with `--daemon`
parity) persist `paused` in `daemon.json`. Due scheduled cycles and
continuous-sync triggers are skipped while manual backups — `limnium backup`,
`Request::Backup`, menu-bar Back Up Now — still run. Status reports
`schedule_paused` with `paused.reason = "user"`.

## Packaging, limits, and verification

`scripts/package-macos-app.sh` compiles both shims for the app's host or
universal architecture slices, embeds them in `Contents/Frameworks/`, and signs
every Mach-O inside-out with Hardened Runtime. `release-preflight.sh` requires
both dylibs, and `Limnium --self-test` checks they are present and non-empty.

GPUI 0.2.2 still exposes no Linux or Windows tray or notification API, so those
platforms keep in-app alerts, opt-in webhooks, and the CLI pause/resume
commands; no tray icon is installed. Unit tests cover the pure payload, dedup,
baseline, display, and preference helpers only — live banners and menu clicks
remain a manual checklist item. See the [features page](/features/) and
[docs](/docs/).
