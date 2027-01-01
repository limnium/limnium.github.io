---
title: "Introducing Limnium: backup and multi-tier access without compromises"
description: "Limnium is a backup and multi-tier access system built on flat content-addressed vaults: sub-file deduplication, Merkle-verified integrity with parity repair, client-side encryption, ranged restore, and tier planning from NVMe to Glacier-class storage."
author: "Limnium"
date: 2026-12-16
publishedAt: "2026-12-16T21:57:28+08:00"
updatedAt: "2027-01-02T00:38:00+08:00"
subjects:
  - Limnium
  - Backup
---

Backup tools ask you to choose a compromise. A backup can be cheap
but slow to restore, fast but opaque about its contents, or simple but
fragile against bit-rot and crashes — and most tools settle the choice by
picking one corner and living with the rest. The defaults that ship on
your desktop and laptop show the cost plainly: virtual machines are excluded
because the backup cannot afford to change them; restores come from
snapshot chains that replay layers to reach a file; the container is
opaque, so you cannot inspect the vault without the tool that wrote it;
and the storage is a cloud service whose retrieval fees appear after the
decision instead of before it.

Limnium is a backup and multi-tier access system built so that the
compromises disappear rather than being budgeted. Its vaults are flat:
one content-addressed, immutable slab namespace, snapshots as thin
manifests, and lookup at any history depth that does not replay chains
because there are none. The name comes from the Greek λίμνη, a lake —
Limnium is the place of the lake, with the depth and calm the name
suggests. The project is developed in the open by Ribose, and its first
usable version is complete: you can run local backups end to end, from
the first snapshot through restore, verification, retention, and recovery.

## The problem with backup containers

The tools Limnium was built against each solve one problem well. Time
Machine makes incremental desktop backup a system feature, and pays for
incremental snapshot chains and shallow transparency. Cloud backup
services make storage elastic, and pay for network lock-in and opaque
pricing. Clone tools and container images make backup images portable,
and pay for image formats that struggle with cloud tiers, integrity, and
space accounting. The pattern repeats: the data structures underneath
each tool were chosen for a narrower problem than the one a user
actually has.

The structural cost shows up in concrete places. To find one file in a
snapshot chain you must replay the chain. A container with its own
internal addressing cannot be range-read over HTTP, so a remote restore
of one file begins with the whole object. A dedup store that assumes one
machine cannot share bytes with another. And a backup that lives only on
local disk has no answer for disks that fail — while a backup that lives
only in a cloud bucket has no answer for the bucket's retrieval prices.

Limnium starts from the data structure and works upward. One vault is
one content-addressed slab namespace: every slab is immutable, named by
its content, and addressable directly. A snapshot is a thin manifest
that lists what the tree looked like at one moment, and because
addressing is flat, every snapshot is one lookup away regardless of
history depth. Deduplication applies across snapshots and across
machines, because the namespace is shared. Integrity is a property of
every slab, because every slab is named by its hash. And because the
data is addressable by content, the same vault can be ranged, mirrored,
repaired, and served over protocols that know how to ask for bytes by
range.

## The vault model

A vault stores slabs in a single flat namespace with names that carry an
ordinal and a content hash (slab-<ordinal>-<hash8>.bin). Slabs are
immutable once written, and they are written before the manifest that
references them — a crash can orphan a slab, but it cannot tear a
snapshot. That ordering is a law of the project rather than an
implementation detail: the writer commits manifests only after the bytes
they name are durable.

The daemon owns the vault. limniumd runs as a resident process and holds
the schedules, the operating system's event journal — FSEvents on macOS,
inotify on Linux, the USN journal on Windows — snapshot execution,
restore orchestration, and scrub schedules. The limnium command-line
interface and the GPUI desktop application are clients of the daemon
over local IPC, a Unix socket or a Windows named pipe speaking JSON-RPC.
Every feature is drivable from either client, and the desktop app is
declared a replaceable client: the daemon is the product boundary, not
the window.

## The engine

The storage layer is separated into its own project. The LimniFS engine,
published to crates.io, carries the image format and its Rust library:
content-addressed slabs, seekable frames of about 256 KiB, codecs,
Merkle roots, Reed-Solomon erasure-correcting parity, signed manifests,
and the cryptographic primitives the vault uses. The engine is
format-only — no cloud integration, no daemon, no product policy — and
Limnium consumes it as a dependency. The split keeps the format stable
against the product's evolution and the product free to change without
touching the bytes on disk.

The engine's properties are the vault's foundation. Slabs are addressed
by hash and verified on write and on decode with BLAKE3. Manifests are
rooted in Merkle trees, and seekable containers carry per-frame
commitments (LMSK v2) so that a single frame can be audited without
reading the whole slab. Parity sets span providers so that a lost slab
can be reconstructed from parity instead of from a new backup run. And
optional encryption sits inside the format rather than around it.

## What a backup stores, and what it costs

Snapshots are incremental through two cooperating mechanisms: a stat
pre-filter that skips unchanged files, and the operating system's event
journal that names files changed since the last snapshot. Changed bytes
are split with content-defined chunking, which is what makes
deduplication survive edits: inserting a byte at the start of a file
shifts every later byte, but content-defined boundaries re-align and the
rest of the file deduplicates against its previous version. The
practical consequence is stated in the project's own example: a 20 GB
virtual machine with 1 MB changed costs megabytes, not gigabytes — the
"exclude the VM from backup" advice becomes unnecessary. A 2 KB edit
costs a few chunks. An unchanged tree reads and writes zero bytes.

Deduplication is not confined to one machine. A shared-vault dedup
registry lets several machines back up into one vault without storing
each other's bytes twice. Compression is chosen per backup through named
profiles in a compression ladder — max-ratio-fast among them — so the
space-versus-speed trade-off is a selection rather than a hardcoded
policy.

Metadata is preserved as a superset across macOS, Linux, and Windows,
and the restore command can report or enforce fidelity: --fidelity
report states what the target filesystem could hold, and strict refuses
a restore that would lose metadata. You see fidelity before you accept
the restore, which is the difference between a backup that restores files
and one that restores them intact.

## Integrity, repair, and audits

Every drop is verified with BLAKE3 on decode and on write, and the
verification surface extends past the checksum. Manifests are rooted in
Merkle trees so that any subset of a snapshot can be proven against the
root. Seekable containers carry per-frame commitments; limnium verify
--frames --sample 64 audits a sample of frames below the drop level — a
scrub that can run over a remote slab through ranged reads. Parity sets
(SlabParitySet) can create erasure-correcting parity across providers
and repair a missing slab from it.

For remote storage, the project defines a proof-of-retrievability audit:
PoR-lite ranged-GET checks against a hash-only commitment manifest let a
third-party auditor confirm that a provider still holds the bytes,
without the auditor receiving the data. Redundancy policies — mirroring
across providers, stripe parity, three-two-one placement, Object-Lock
retention — are modelled in the same subsystem, so the answer to what
happens when a provider fails is data the vault can state.

## Client-side encryption

Encryption is a first-class layer of the vault format. A 32-byte master
key from a CSPRNG wraps per-recipient envelopes: X25519 key agreement,
HKDF-SHA256 derivation, and XChaCha20-Poly1305 authenticated encryption.
Vault drops are sealed client-side, and manifests are signed with
Ed25519. Rotation is envelope-only — key add, key remove, and key
rewrap change who can open the vault without rewriting a single stored
slab. The design states its own boundary honestly: the manifest, vault
index, and catalog remain readable as structure, which the design
documents record. Encryption protects the stored bytes and the drop
contents; a fully zero-knowledge vault is not claimed.

## Restore, recovery, and the two-Mac workflow

Restore begins from any snapshot and any path. You can restore a whole
snapshot, a subtree, or a single file; ls, cat, and diff enumerate and
compare entries at a point in time; ranged reads fetch only the bytes
your restore needs. Delta sync restores into an existing tree — a
snapshot with one percent of its content changed writes at most one
percent of bytes, a property the test suite checks. Verification runs
on every decode, so a corrupted slab is caught at the moment it would
have entered a restored file.

The project also ships a recovery workflow for a case backup tools
rarely handle well: two machines that backed up overlapping trees into
separate vaults. limnium consolidate analyze, reconstruct, and merge
reconcile the two, and the result comes with a decision report
(.limnium-merge-report.json). Only exact content-hash duplicates
auto-resolve; similar-but-different files go to a review queue with
vault-backed undo, on the principle that a backup may merge what it can
prove and must ask about the rest. If you are leaving a disk-image
workflow, export sparsebundle writes slab bands in a sparsebundle-shaped
container — an export shape for interchange, not a mountable disk image.

## Retention and tiering

Retention is governed by a GFS policy: hourly, daily, weekly, monthly,
and yearly buckets, --keep-latest for recency, legal holds that nothing
prunes past, per-path prefix and glob rules (limnium retention --path
databases --keep-latest 2), and --dry-run shows you exactly what a
policy would delete. The daemon applies the policy after every snapshot
it takes, so retention is enforced continuously rather than by memory.

Storage tiers follow the age of slabs. A vault declares how long slabs
stay hot and warm ([tiers] hot_days, warm_days), limnium tier plan
projects the monthly cost of the schedule, limnium tier apply records
the transitions, and limnium warm-back restores previous classes with a
retrieval-cost estimate printed before anything is fetched. The
provider price model covers local disks and self-hosted S3-compatible
storage alongside the major object stores — Backblaze B2, Wasabi,
Cloudflare R2, and the three S3 Glacier classes — at current list
prices. The honest boundary: actual cloud lifecycle transitions and SDK
integration are roadmap work, and the cost machinery models the clouds
the vault can already speak to; the current provider list is in the
[providers guide](/providers/).

## Limitations

The first usable version covers local backups end to end. Tiered cloud
lifecycle transitions and SDK integration are roadmap work. Encryption
protects the stored bytes and the drop contents, but the manifest, vault
index, and catalog remain readable as structure — a fully zero-knowledge
vault is not claimed. The macOS build is ad-hoc signed until release
signing secrets are configured, and the Linux and Windows artifacts are
unsigned, with `SHA256SUMS` and build-provenance attestations as their
integrity record.

## Status and availability

Limnium's first usable version works end to end for local backups. Your
first run is three commands:

```sh
limnium init                                    # ~/.limnium/vault (or --vault DIR)
limnium backup ~/Documents --tag first          # incremental from here on
limnium restore 1 --to /tmp/restored            # whole snapshot, or --path sub/tree
```

Under them are init, incremental backup, snapshot listing, restore,
verification, refcount and GFS pruning, the two-Mac recovery workflow,
client-side encryption, sparsebundle export, and the tier planner, with
limniumd serving the CLI and the desktop app over IPC. A nightly soak
workflow pins the product-scale contract with ten thousand snapshots and
time budgets for listing, status, verification, restore, analysis, and
prune. The roadmap, tracked in the open in the product repository,
continues with tiered storage locators, cross-cloud infrastructure, and
the frame-audit work on the engine's line.

The product builds from source with Rust 1.91 or later: cargo build
--release produces the limnium CLI, the limniumd daemon, and the GPUI
desktop app. The workspace is licensed Apache-2.0 and the LimniFS
engine Apache-2.0 OR MIT; the source lives in the limnium and limnifs
organizations on GitHub, and the documentation, feature reference, and
command reference are published on this site.

The architecture draws one boundary that the rest of the design
follows: format and policy stay apart. The engine is a format library
with no opinion about clouds, daemons, or product behavior; the daemon
is the single policy holder — schedules, retention, tiers, recovery —
and every client, from the terminal to the desktop window, reaches it
through the same local protocol.

A backup is a promise about your worst day — the day your disk fails, a
file is overwritten, or a provider disappears. Limnium's design is
aimed at that day: flat addressing that needs no replay, content
addressing that proves what was restored, parity that repairs what was
lost, encryption that keeps your keys at home, and cost that is printed
before you spend it.
