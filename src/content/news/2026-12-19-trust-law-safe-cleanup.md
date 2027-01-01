---
title: "How Limnium keeps AI and cleanup safe: Trust law, confirmation, and vault-backed undo"
description: "Limnium's safety model for AI assistance and disk cleanup is structural: exact content-hash duplicates are the only auto-selectable candidates, similar items go to review, every move needs an exact plan-id confirmation, and a vault snapshot is the undo point."
author: "Limnium"
date: 2026-12-19
publishedAt: "2026-12-19T01:18:55+08:00"
subjects:
  - Limnium
  - Trust law
  - Safety
  - Cleanup
---

A cleanup utility deletes the wrong folder. Limnium's answer is not a promise
to be careful; it is a chain of checks where each step can refuse the next. The
same safety model now covers disk cleanup, folder organization, and the opt-in
AI assistant.

## The Trust law

Only exact duplicates — identical ordered sequences of content-defined chunk
hashes — are auto-selectable. Everything similar goes to a
review queue with policy suggestions and a decision report. The rule governs the
AI work: `limnium ai duplicates` marks exact clusters
`trust: "exact"` and near or perceptual clusters `review_required`. AI
suggestions are always advisory (`advisory: true`), and the command never
deletes or moves a file. To act on an exact cluster you still go through
`limnium duplicates cleanup` and the confirmed execute flow. Snapshot copies
are immutable history and are never cleanup candidates.

`limnium space scan` never follows symlinks and counts hardlinks once. A space
scan reports logical bytes, hardlink-aware unique bytes, allocated blocks, top
directories, largest files, and the errors it hit, and the live Explorer refuses
missing, escaping, or out-of-root paths before it opens anything.
`limnium space junk` walks explicit roots only — it will not scan your home
directory implicitly — classifies by deterministic heuristics with age gates and
bounds, skips symlinks, and reports unreadable entries; permission-denied scan
errors carry a deterministic `privilege_hint` naming `sudo` or Administrator and
never trigger an elevation on their own. `limnium reclaim simulate` is always
read-only.

Near duplicates (Jaccard chunk-set overlap) and perceptual clusters (aHash+dHash
image and pitch-contour audio fingerprints) are therefore review-only: the
auto-selectable set is the exact clusters and nothing else.

## Plans are data, confirmation is explicit

A cleanup plan is stateless JSON: sorted files, size, mtime, a BLAKE3 content
fingerprint, and a deterministic `plan_id` over source, selector, backup, and
file list. `limnium reclaim
cleanup` and `limnium duplicates cleanup` only write plans; with `--backup`,
Limnium snapshots the source first so the plan records the backup sequence.

`reclaim execute` verifies the plan digest first, so a tampered plan is refused.
It then requires `--confirm <plan_id>` — a missing or wrong token is refused.
Before moving anything it revalidates every listed file: a regular non-symlink
file inside the source, with the recorded size, mtime, and content fingerprint
still matching. Only then does it move files to the Trash; it never deletes, and
if a move fails, the moves already completed are rolled back. The daemon re-runs
the same validation over IPC, and the GUI requires the exact plan id before
offering the move.

## What each gate checks, in order

A confirmed cleanup runs as a fixed sequence, and every step has its own refusal.

1. **Scan.** `limnium space scan` reads metadata only, and `limnium space junk`
   classifies only under the roots you name. Neither mutates anything.
2. **Plan.** A plan is written, never applied: the stateless JSON above, with the
   backup sequence recorded when `--backup` snapshotted the source first.
3. **Confirm.** Execute verifies the plan digest, then requires the exact
   `plan_id`. A tampered plan, a missing token, and a wrong token are three
   separate refusals.
4. **Revalidate.** Every listed file is re-read, and a file that changed since
   the plan was written is not moved.
5. **Move.** To the Trash, never a delete, with completed moves rolled back on
   failure. On macOS the destination is the OS-native Trash through
   `LimniumTrash.dylib` (`NSFileManager` Trash, with Finder Put Back); on Linux
   it follows the freedesktop.org Trash specification (`.trashinfo` with a topdir
   fallback); on Windows it goes through `SHFileOperationW` to the Recycle Bin —
   and an explicit `--trash-dir` still selects a same-volume rename.
6. **Undo.** A plan with a backup snapshot reverses into a tree restored from the
   vault.

Dry runs validate the plan and report its destinations without touching disk.

## Undo is a vault restore

`limnium reclaim undo --plan <file> --to <dir>` restores the plan's pre-cleanup
vault snapshot, so recovery does not depend on Trash still holding the files.
Plans without a backup snapshot have no vault undo and say so. The folder
organizer uses the same pattern: a canonical SHA-256-prefix plan id, a
pre-organize vault snapshot by default, a journal written as moves progress, and
an undo that reverses applied moves in reverse order only when the destination
exists and the source is absent. If something conflicts, undo stops, reports
what was reversed and what remains, and exits non-zero rather than overwriting
data.

## AI output is untrusted input

Model replies are parsed as strict JSON and validated against the exact universe
Limnium sent: every cluster id appears once, keep and delete are exact member
paths, keep is non-empty and disjoint from delete, confidence is in range,
reasons are non-empty, extra keys are rejected. Organize moves are checked
against the filesystem: relative paths only, no escaping the root, no existing
destinations, no symlink ancestors, no nested destinations. Any violation is a
clear error, never a partial apply. The model's judgment can still be wrong,
which is why the plan is shown for review before `apply` and why `--dry-run`
sends nothing and resolves no credential.

The context a reply is validated against is itself bounded and deterministic:
16 KiB for `ai ask`, 64 KiB for the duplicate digest, and 256 KiB for the
organizer inventory, which is metadata only and capped at 500 files by default.
Conversation history is capped at 8 turns and 16 KiB, and `max_requests_per_call`
(default 1, at least 2 for the read-only tool loop) is a hard request budget,
with the tool loop itself capped at 4 calls per response and 8 per command. The
organizer's `apply` re-checks the SHA-256 fingerprint recorded for each source
file at plan time — streamed locally, never sent to the model — before the first
move and again before each rename, refusing a modified source; legacy plans
without fingerprints keep the existence, type, and absence checks. Duplicate
review takes `--from-snapshots` and `--include-snapshots` so the model sees the
same universe the scanner reported, and snapshot members stay immutable history.

## What safety does not mean

The check-then-rename window is not atomic against a racing writer. Cleanup moves
regular files only — cache, temp, log, and empty directory entries are reported,
not automatically removed. Legacy organizer plans without fingerprints
revalidate existence and type rather than content.

The Windows Recycle Bin has no programmatic undo. If a batch fails halfway,
earlier files stay in the Recycle Bin and the error says how many remain; the way
back is Explorer or the plan's pre-cleanup vault snapshot, and Limnium says so
rather than claiming a rollback. Items the Recycle Bin cannot accept — files
larger than the per-volume allowance, or volumes with the Recycle Bin disabled —
may be permanently removed by Windows, which is one more reason the vault
snapshot, not the Trash, is the undo point.

Credential references are resolved in memory and redacted, but an operator who
configures a remote model endpoint is still sending paths and metadata to that
endpoint — never file contents. Review before you confirm. See the
[features page](/features/) for the full safety surface.

The December releases that filled these gates in are collected in
[Space, duplicates and safe cleanup](/blog/2026-12-28-space-duplicates-cleanup/)
and [The AI assistant and the policy engine](/blog/2026-12-28-ai-assistant-policy-engine/).
