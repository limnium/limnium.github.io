---
title: "Beyond Time Machine and iCloud: recovery kits, continuous sync, and device/photo backup"
description: "Limnium now ships recovery plans, self-contained recovery kits with checksum verification, guided local and serve targets, an opt-in APFS snapshot hook, a local setup preset, iPhone/iPad backup import, Photos library backup and export, and debounced continuous encrypted sync."
author: "Limnium"
date: 2026-12-19
subjects:
  - Limnium
  - Recovery
  - Time Machine
  - iCloud
---

Two defaults cover most desktop backup needs: Time Machine for the Mac and
iCloud for devices and photos. Limnium now matches both experiences — and keeps
the data in a vault you own, with client-side encryption, content-defined
deduplication, verified integrity, and version history. The same work adds a
recovery kit you can carry to a bare machine, guided targets, and sync that
reacts to changes instead of only to a timer.

## Time Machine parity

`limnium recovery plan` derives a redacted runbook from vault state: vault path,
snapshot summary, public recipient key metadata, provider references, and
concrete restore, verify, and drill commands. `limnium recovery bundle --to
/Volumes/RECOVERY-KIT` writes a self-contained kit — copied `limnium` and
`limniumd` binaries, `RECOVERY.md`, `recovery.json`, `SHA256SUMS`, and
`restore.sh` / `restore.ps1` scripts that verify the kit before running.
`limnium recovery verify <kit>` checks every digest and exits non-zero on tamper
or missing files.

`limnium target add --path /Volumes/TimeCapsule --schedule` pairs a local disk
or mounted share as a `local-dir` provider, and `--serve-url` pairs a `limnium
serve` host with a credential reference after probing health and catalog.
`limnium setup --local` is the set-and-forget preset: initialize the vault if
needed, pick common source folders, apply a 1-hour RPO, GFS retention defaults,
and health alerts.

On macOS, an opt-in hook (`limnium backup --apfs-snapshot` or `limnium
schedule --apfs-snapshot`) asks `tmutil localsnapshot` for a local APFS snapshot
before reading the source. It is off by default, is a no-op with a clear warning
when `tmutil` is unavailable or fails, and never fails a backup. It is a
consistency aid, not a durable copy — the vault remains the backup.

Browsing old versions works through the app's Timeline, Explorer, Restore, and
Search screens over daemon IPC, through CLI `find`, `versions --history`, `ls`,
`cat`, `diff`, and `space diff`, and through the read-only WebDAV bridge
(`limnium serve --webdav`) that Finder can mount for Quick Look previews.

## iCloud parity

`limnium device inspect`, `import`, and `verify` handle Finder/iTunes-style
iPhone and iPad backups. Inspection reads XML `Info.plist` and `Manifest.plist`
metadata with a pure-Rust plist reader (device name, product type and version,
UDID, serial, encryption flag; binary `bplist00` files warn instead of failing)
and reports tree counts and bytes. Import snapshots the backup
incrementally and validates a deterministic sample (default 8 files) or every
file (`--verify full`) by restoring and comparing bytes. Encrypted backups
import as opaque trees; Limnium does not claim to decrypt them and `Manifest.db`
is never parsed.

`limnium photos inspect`, `backup`, and `export` do the same for a
`.photoslibrary` package: inspect reports asset counts and bytes by extension,
`resources/` and `database/` presence; backup snapshots the package; export
restores the whole library or only `originals/` with a verification report
against the snapshot manifest. The Photos SQLite database is backed up
byte-for-byte and never parsed.

Continuous sync turns the OS event journal into a debounced snapshot trigger:
`limnium schedule --source ~/Documents --continuous 30` snapshots after 30
seconds of journal quiet, capped by a maximum delay and a minimum interval. It
is optional and off by default; enabling it requires a `limniumd` built with the
`watch` feature (otherwise periodic RPO snapshots continue). Every snapshot is
immutable, uses the vault's existing client-side encryption, and follows the
existing restore conflict rules.

## Honest limits

This is an import, backup, and export path — no on-device iOS app, no automatic
device backup agent, no Finder mount of a device backup. Encrypted
iOS backups stay encrypted, binary plists are not parsed for display metadata,
and the Photos SQLite store is opaque. Messages and contacts export are not
implemented. There is no drag-and-restore Finder extension and no in-app
bootable media writer; a recovery kit plus OS installer media is the documented
flow. APFS local snapshots are bounded by APFS retention and are not a backup.
Continuous sync's watchers cover the source list as it stands when they start —
restart the daemon after adding sources. See the [features page](/features/) and
[getting-started guide](/docs/getting-started/).
