---
title: "How Limnium keeps AI and cleanup safe: Trust law, confirmation, and vault-backed undo"
description: "Limnium's safety model for AI assistance and disk cleanup is structural: exact content-hash duplicates are the only auto-selectable candidates, similar items go to review, every move needs an exact plan-id confirmation, and a vault snapshot is the undo point."
author: "Limnium"
date: 2026-12-19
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

`limnium space scan` never follows symlinks and counts hardlinks once.
`limnium space junk` walks explicit roots only — it will not scan your home
directory implicitly — classifies by deterministic heuristics, skips symlinks,
and reports unreadable entries. `limnium reclaim simulate` is always read-only.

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
still matching. Only then does it move files to the Trash directory by
same-volume rename; it never deletes. If a rename fails, moves already completed
are rolled back. The daemon re-runs the same validation over IPC, and the GUI
requires the exact plan id before offering the move.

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

## What safety does not mean

Apply revalidates existence and type, not content
hashes for the organizer, and the check-then-rename window is not atomic against
a racing writer. Cleanup moves regular files only — cache, temp, log, and empty
directory entries are reported, not automatically removed. Trash is a directory
rename, not the OS Trash API. Credential references are resolved in memory and
redacted, but an operator who configures a remote model endpoint is still
sending paths and metadata to that endpoint — never file contents. Review before
you confirm. See the [features page](/features/) for the full safety surface.
