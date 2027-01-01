---
title: "Limnium 0.1.0: recovery kits, bootable media, WORM holds and a signed catalog anchor"
description: "Limnium 0.1.0 shipped on 25 December with self-contained recovery kits, a bootable recovery media writer, debounced continuous sync, iPhone/iPad and Photos backup, provider-side WORM manifest locking, legal-hold reconciliation, and a signed catalog anchor that classifies rollback — plus three-platform release artifacts with Sigstore build provenance."
author: "Limnium"
date: 2026-12-28
publishedAt: "2026-12-28T05:37:08+08:00"
subjects:
  - Limnium
  - Recovery
  - Security
---

Limnium 0.1.0 is the first tagged release: published on 25 December 2026,
attached to the `v0.1.0` tag on GitHub Releases. This page tells the recovery
and integrity half of the December wave in full. Five site posts published
between 19 and 25 December are folded into it, and each former URL redirects to
its entry in the list at the end of this page.

The through-line is the worst day. A backup is a promise about the day a disk
fails, a vault is rolled back, or a provider turns out to hold fewer bytes than
it claimed — and in one week Limnium added what that day needs: a plan you can
read, a kit you can carry to a bare machine, a writer that puts the kit on
installer media, device and photo import for the two Apple defaults, continuous
sync for the gap between schedules, WORM locking and legal holds that follow the
data onto the provider, and a signed anchor that turns "the catalog looks
shorter than I remember" into a command that exits non-zero.

One arc is worth naming, because it shows how the wave closed its own gaps. On
19 December the recovery post listed "no in-app bootable media writer; a
recovery kit plus OS installer media is the documented flow" as an honest limit.
On 22 December the writer landed
([#182](https://github.com/limnium/limnium/pull/182)), and the limit is gone.

Evidence for everything below is in the
[0.1.0 release notes](https://github.com/limnium/limnium/releases/tag/v0.1.0),
which itemize every wave pull request, the
[compare view, wave 5 → v0.1.0](https://github.com/limnium/limnium/compare/af59d0d...v0.1.0)
(99 commits), and the
[Time Machine guide](https://github.com/limnium/limnium/blob/main/docs/time-machine.md),
[iCloud guide](https://github.com/limnium/limnium/blob/main/docs/icloud.md),
and [ransomware and WORM guide](https://github.com/limnium/limnium/blob/main/docs/ransomware.md)
in the repository.

## Recovery plans and a kit you can carry

`limnium recovery plan` derives a redacted runbook from vault state: the vault
path, a snapshot summary, public recipient key metadata, provider references,
and concrete restore, verify, and drill commands. `limnium recovery bundle --to
/Volumes/RECOVERY-KIT` writes a self-contained kit — copied `limnium` and
`limniumd` binaries, `RECOVERY.md`, `recovery.json`, `SHA256SUMS`, and
`restore.sh` / `restore.ps1` scripts that verify the kit before running — and
`limnium recovery verify <kit>` checks every digest, exiting non-zero on tamper
or missing files. The kit is the answer to the machine that has nothing on it:
no package manager, no Rust toolchain, no prior install.

Two pairing commands replace hand-edited configuration. `limnium target add
--path /Volumes/TimeCapsule --schedule` pairs a local disk or mounted share as a
`local-dir` provider; `--serve-url` pairs a `limnium serve` host with a
credential reference after probing health and catalog. `limnium setup --local`
is the set-and-forget preset: initialize the vault if needed, pick common source
folders, apply a 1-hour RPO, GFS retention defaults, and health alerts.

On macOS an opt-in hook (`limnium backup --apfs-snapshot` or `limnium schedule
--apfs-snapshot`) asks `tmutil localsnapshot` for a local APFS snapshot before
reading the source. It is off by default, is a no-op with a clear warning when
`tmutil` is unavailable or fails, and never fails a backup. It is a consistency
aid, not a durable copy — the vault remains the backup, and APFS local snapshots
are bounded by APFS retention.

Browsing old versions runs through the app's Timeline, Explorer, Restore, and
Search screens over daemon IPC, through the CLI's `find`, `versions --history`,
`ls`, `cat`, `diff`, and `space diff`, and through the read-only WebDAV bridge
(`limnium serve --webdav`) that Finder can mount for Quick Look previews.

## Device and photo backup

`limnium device inspect`, `import`, and `verify` handle Finder/iTunes-style
iPhone and iPad backups. Inspection reads the XML `Info.plist` and
`Manifest.plist` metadata with a pure-Rust plist reader — device name, product
type and version, UDID, serial, encryption flag — while binary `bplist00` files
warn instead of failing, and reports tree counts and bytes. Import snapshots the
backup incrementally and validates a deterministic sample (8 files by default) or
every file (`--verify full`) by restoring and comparing bytes. Encrypted backups
import as opaque trees: Limnium does not claim to decrypt them, and
`Manifest.db` is never parsed.

`limnium photos inspect`, `backup`, and `export` do the same for a
`.photoslibrary` package. `inspect` reports asset counts and bytes by extension
and whether `resources/` and `database/` are present; `backup` snapshots the
package; `export` restores the whole library or only `originals/` with a
verification report against the snapshot manifest. The Photos SQLite database is
backed up byte for byte and never parsed.

## Continuous sync

Continuous sync turns the operating system's event journal into a debounced
snapshot trigger: `limnium schedule --source ~/Documents --continuous 30`
snapshots after 30 seconds of journal quiet, capped by a maximum delay and a
minimum interval. It is optional and off by default, and enabling it requires a
`limniumd` built with the `watch` feature — otherwise periodic RPO snapshots
continue. Every snapshot is immutable, uses the vault's existing client-side
encryption, and follows the existing restore conflict rules. The watchers cover
the source list as it stands when they start, so restart the daemon after adding
sources.

## Bootable recovery media

`limnium recovery media --image <INSTALLER.iso> --device <PATH> [--kit-to <DIR>]
[--confirm <PLAN_ID>] [--no-verify] [--bin-dir <DIR>] [--json]` writes a
user-supplied OS installer image to a target and optionally adds the recovery
kit to it.

The plan is read-only. It streams the image for its SHA-256 and size, classifies
the target — a regular file, or a Unix block device such as `/dev/rdiskN` or
`/dev/sdX` — probes capacity and refuses an image that cannot fit, validates an
optional kit directory, and returns a deterministic plan id over the canonical
target, image hash, and kit target. Writing requires the exact
`--confirm <plan_id>`; a mismatched or missing confirmation returns
`PolicyRefused` before the target is opened. The image is streamed in 4 MiB
chunks, `sync_all`ed, and read back to verify its SHA-256 (skippable with
`--no-verify`). Block devices are opened read and write with `O_EXCL`, so a
mounted or busy device fails with an unmount message instead of writing under a
live filesystem. With `--kit-to`, the self-contained kit is written under
`<kit-to>/limnium-recovery/` by the existing bundle writer and verified.

Raw block-device writing is Unix-only; regular-file image targets work on macOS,
Linux, and Windows. The desktop app adds Settings → **Bootable recovery media**
with image, device, and kit fields, a destructive warning, a verify toggle, and
**Write media** gated on typing the exact plan id, and `--daemon recovery media`
maps the same plan and write requests over daemon IPC.

## WORM: manifests locked on the provider, holds that follow them

Signed snapshots and Merkle roots prove what a vault holds; they do not stop
anyone with write access from deleting it. Two commands carry snapshot state
onto the provider side, where Object Lock can.

`limnium worm sync-manifests [--provider ID]... [--dry-run] [--json]` uploads
the catalog's snapshot manifests (`snapshots/<manifest>`) to S3 providers that
are WORM/Object-Lock eligible and locks them with the configured retention
policy (`worm.lock_manifests`, active mode, `retention_days > 0`). The WORM
ledger keeps the canonical `manifest:<file>` key while the provider object lives
at `snapshots/<manifest>`, and general `cloud_sync` stays slabs-only. Reruns are
idempotent: a manifest whose ledger lock is active is skipped when the provider
object still exists, and re-uploaded when it is missing. The command refuses
retrieval-class targets — manifests never live there — validates explicit
`--provider` targets against WORM eligibility, and reports failures and warnings
per manifest and provider deterministically. `--dry-run` makes zero network
calls and includes a per-provider price-book cost preview for the planned
uploads.

`limnium hold sync-providers [--provider ID]... [--dry-run] [--json]` reconciles
the current snapshot legal holds (`daemon.json` `retention.hold`, managed by
`limnium hold add/remove`, the desktop Legal holds panel, and anomaly pinning)
onto provider-side S3 Object Lock legal holds. The desired object set for each
held snapshot is its manifest object plus every slab object the snapshot
references, resolved through the slab index and named exactly as cloud sync
names them. Newly covered objects receive `PutObjectLegalHold` ON; objects this
flow previously held are released (`OFF`) only when no held snapshot references
them any more; unchanged objects make no API call. Missing remote objects — a
slab not yet synced to that provider, for example — are counted and warned,
never aborting the run. Reconciliation state lives locally in
`<vault>/worm-provider-holds.json` (atomic write, sorted), one record per
provider and object with the owning snapshot sequence numbers; non-target
providers are left untouched with a warning. With zero snapshot holds the
command reconciles prior provider holds away cleanly, and `--dry-run` performs
zero network calls while reporting the exact adds and removes. The command is
direct-only: `--daemon` returns a clear error.

The desktop side landed in the same stretch. The Policy screen lists current
legal holds as sorted chips, shows the latest anomaly summary (incidents,
severity, recommended sequence), and pins or releases holds through the existing
`holds`/`holds-set` IPC with an optional dry-run preview and refresh; the CLI
twins remain `limnium hold list|add|remove`.

## The signed catalog anchor

Signed snapshots sign each thin manifest (`snapshots/<manifest>.sig`, Ed25519
over the manifest digest, signer pinned in `keys/signers.json`), so tampered or
substituted snapshot content is rejected. The catalog itself — `catalog.json`,
the plaintext list of snapshot rows — was still mutable state: an attacker with
write access to the vault could delete rows or replay an older catalog, hiding
newer snapshots even though every manifest was signed.

The anchor closes that gap. It records the BLAKE3 digest of `catalog.json`, the
snapshot count, and the highest sequence number at signing time in a canonical
payload, signs it with the vault's Ed25519 signing identity (the same `.limsig`
bundle format as manifest signatures), and pins the signer in
`keys/signers.json`.

- **Automatic on signed snapshots.** Every `limnium backup --signing-key …` (and
  daemon schedule signing) writes `<vault>/catalog.anchor.json` right after the
  catalog commit.
- **Automatic on prune when configured.** `limnium prune` re-anchors the catalog
  when a signing key is configured (`daemon.json` / policy `signing_key`), so a
  legitimate prune does not look like a rollback.
- **Authenticated counts.** The signature covers the whole anchor payload, not
  just the digest, so editing `snapshots`, `max_seq`, or `created_ms` invalidates
  it.

`limnium anchor show` prints the local anchor document,
`limnium anchor sign [--signing-key PEM] [--out FILE]` signs the current catalog
head (defaulting to the configured signing key) and can write a copy for offsite
storage, and `limnium anchor verify [--file FILE]` verifies the anchor signature
against the pinned trusted signers and compares it with the live catalog:

| status | meaning |
|---|---|
| `fresh` | current `catalog.json` bytes match the anchor digest |
| `ahead` | the catalog advanced past the anchor (newer snapshots since signing) |
| `rollback` | the catalog is behind the anchor — older listings replayed or snapshots removed without re-anchoring |
| `modified` | the catalog differs from the anchor without being behind it |

A failing `verify` — invalid or untrusted signature, `rollback`, or `modified` —
exits non-zero. Because an attacker who controls the vault can roll back the
local anchor together with the catalog, copy the anchor offsite and verify that
copy: a replayed catalog and local anchor are then detected against the anchor
held outside the attacker's reach.

```sh
limnium backup ~/Documents --signing-key signer.pem --json
limnium anchor sign --signing-key signer.pem --out offsite-anchor.json --json
limnium anchor verify --file offsite-anchor.json --json
```

## What 0.1.0 shipped, and how to check it yourself

- **macOS 14+ universal DMG** (`Limnium-0.1.0.dmg`, Apple silicon + Intel) with
  the desktop app, the `limnium`/`limniumd` helpers, the Spotlight and File
  Provider extensions, and Sparkle.
- **Linux x86_64**: `limnium-0.1.0-x86_64-linux.tar.gz` (CLI, daemon, GPUI app,
  README, systemd user unit), `limnium_0.1.0_amd64.deb`, and
  `limnium-0.1.0-1.x86_64.rpm`, with `SHA256SUMS-linux`.
- **Windows x86_64**: `limnium-0.1.0-x86_64-windows.zip` (CLI, daemon, app), the
  WiX installer `limnium-0.1.0-x86_64.msi` (Program Files install; the workflow
  skips it gracefully on a runner without WiX), and `SHA256SUMS-windows`.
- **Supply chain**: `sbom.cyclonedx.json` (CycloneDX, full Cargo workspace
  graph), `SHA256SUMS` (DMG + SBOM), and the rendered Homebrew cask and formula
  as `limnium-cask.rb` / `limnium-formula.rb`.

The owner-gated `release` workflow never creates tags. A `resolve` job validates
the version and the existing `vX.Y.Z` tag; a `deny` job runs `cargo-deny`
(advisory and license scan) on the release commit; only then do the packaging
jobs build with the pinned Rust 1.100.1 toolchain (`RUSTUP_TOOLCHAIN` overrides
the repository's `rust-toolchain.toml`), `Cargo.lock` (`--locked`), and
`SOURCE_DATE_EPOCH` from the tag commit. Every GitHub Action is pinned to a
commit SHA, permissions are minimal (`contents: read` by default; write scopes
only on the packaging jobs), and each packaging job attests its artifacts with
`actions/attest-build-provenance` before attaching them. The macOS job then
re-downloads the published DMG, verifies the checksums, mounts it, and
self-tests the bundled helpers.

```sh
gh release download v0.1.0 --repo limnium/limnium \
  -p 'Limnium-0.1.0.dmg' -p 'SHA256SUMS' -p 'sbom.cyclonedx.json'
shasum -a 256 -c SHA256SUMS
gh attestation verify Limnium-0.1.0.dmg --repo limnium/limnium
gh attestation verify sbom.cyclonedx.json --repo limnium/limnium
```

The attestations are Sigstore build-provenance statements bound to this
repository, the workflow, the tagged commit, and the run; the Linux tarball,
`.deb`, `.rpm`, Windows zip, and MSI carry the same attestations.

## Honest status

The 0.1.0 macOS DMG is **ad-hoc signed**: no Apple Developer ID or notarization
secrets are configured in the repository yet, so Gatekeeper requires
right-click → Open on first launch. The same workflow signs and notarizes once
those secrets exist. Linux and Windows artifacts are unsigned by a platform
certificate; integrity is the SHA-256 checksums plus the build-provenance
attestations. Release tags are not signed yet (owner-side), and the independent
security review remains a pre-1.0 gate.

On the recovery side the boundaries are equally plain. This is an import,
backup, and export path — no on-device iOS app, no automatic device backup
agent, no Finder mount of a device backup. Encrypted iOS backups stay encrypted,
binary plists are not parsed for display metadata, and the Photos SQLite store
is opaque. Messages and contacts export is not implemented. Cross-app
drag-and-restore is not available under GPUI 0.2.2, so restore-to-original is an
explicit button action and Finder drag-out comes from the File Provider
extension.

## Where the rest of the wave went

The December wave was bigger than recovery. The provider and transport work —
in-process rustls HTTPS, OAuth2 consumer clouds, the pure-Rust SSH-2/SFTP and
SMB2/3 providers, the read-only FUSE mount, mTLS and keychain credentials — is
in [Every provider in pure Rust](/blog/2026-12-28-providers-pure-rust-transports/).
The desktop and packaging work — Linux desktop CI, the Windows app, trays,
native notifications, Quick Look, Finder and Spotlight, and the deterministic
packages — is in
[One codebase, three desktops](/blog/2026-12-28-desktop-platforms-packages/).
The assistant and the policy engine are in
[The AI assistant and the policy engine](/blog/2026-12-28-ai-assistant-policy-engine/).
Space scanning, duplicates, native Trash and perceptual coverage are in
[Space, duplicates and safe cleanup](/blog/2026-12-28-space-duplicates-cleanup/).

Three posts stand on their own and are not folded:
[Introducing Limnium](/blog/2026-12-16-introducing-limnium/),
[the desktop UX wave](/blog/2026-12-21-desktop-ux-light-mode-finder-provider/),
and the safety model in
[Trust law, confirmation, and vault-backed undo](/blog/2026-12-19-trust-law-safe-cleanup/).
The engine's own release train is in
[LimniFS engine 0.3.73–0.3.86](/blog/2026-12-28-limnifs-engine-0-3-73-0-3-86-release-train/).

## The posts folded into this page

- <span id="release-0-1-0"></span>**Limnium 0.1.0 released** — 2026-12-25 — the
  first tagged release: three-platform artifacts, CycloneDX SBOM, pinned and
  attested release workflow, ad-hoc macOS signing.
- <span id="recovery-kits"></span>**Beyond Time Machine and iCloud: recovery
  kits, continuous sync, and device/photo backup** — 2026-12-19 — recovery plan,
  bundle and verify; guided targets and the `--local` preset; the APFS snapshot
  hook; iPhone/iPad and Photos backup; debounced continuous sync.
- <span id="recovery-media"></span>**Finder domain registration, bootable
  recovery media, AI streaming everywhere, and legal-hold management** —
  2026-12-22 — the bootable media writer and the desktop legal-hold panel are
  here; Finder domain registration is in
  [One codebase, three desktops](/blog/2026-12-28-desktop-platforms-packages/),
  and AI streaming over IPC is in
  [The AI assistant and the policy engine](/blog/2026-12-28-ai-assistant-policy-engine/).
- <span id="worm-sync"></span>**Provider-side WORM manifest sync and
  snapshot-hold provider legal holds** — 2026-12-23 — `worm sync-manifests` and
  `hold sync-providers`.
- <span id="catalog-anchor"></span>**Signed catalog anchor: tamper-evident
  catalog listings and rollback detection** — 2026-12-24 — `catalog.anchor.json`
  and `anchor show|sign|verify`.
