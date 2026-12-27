---
title: "Provider-side WORM manifest sync and snapshot-hold provider legal holds"
description: "Limnium adds limnium worm sync-manifests — upload and Object-Lock snapshot manifests on WORM-eligible S3 providers — and limnium hold sync-providers, which reconciles snapshot legal holds onto provider-side S3 legal holds with dry-run planning, idempotent reruns, and a local state file."
author: "Limnium"
date: 2026-12-23
subjects:
  - Limnium
  - Security
  - WORM
  - Providers
---

## Provider-side manifest sync

`limnium worm sync-manifests [--provider ID]... [--dry-run] [--json]` uploads the catalog's snapshot manifests (`snapshots/<manifest>`) to S3 providers that are WORM/Object-Lock eligible and locks them with the configured WORM retention policy (`worm.lock_manifests`, active mode, `retention_days > 0`):

- The WORM ledger keeps the canonical `manifest:<file>` key while the provider object lives at `snapshots/<manifest>`; general `cloud_sync` stays slabs-only.
- Reruns are idempotent: a manifest whose ledger lock is active is skipped when the provider object still exists, and re-uploaded when it is missing.
- Refuses retrieval-class targets (manifests never live there), validates explicit `--provider` targets against WORM eligibility, and reports failures/warnings per manifest and provider deterministically.
- `--dry-run` makes zero network calls and includes a per-provider price-book cost preview for the planned uploads.

## Snapshot holds mapped to provider legal holds

`limnium hold sync-providers [--provider ID]... [--dry-run] [--json]` reconciles the current snapshot legal holds (`daemon.json retention.hold`, managed by `limnium hold add/remove`, the desktop Legal holds panel, and anomaly pinning) onto provider-side S3 Object Lock legal holds:

- The desired object set for each held snapshot is its manifest object plus every slab object referenced by the snapshot (resolved through the slab index and named exactly as cloud sync names them).
- Newly covered objects receive `PutObjectLegalHold` ON; objects this flow previously held are released (`OFF`) only when no held snapshot references them any more; unchanged objects make no API call.
- Missing remote objects (for example, a slab not yet synced to that provider) are counted and warned, never aborting the run.
- Reconciliation state is kept locally in `<vault>/worm-provider-holds.json` (atomic write, sorted), one record per provider/object with the owning snapshot sequence numbers; non-target providers are left untouched with a warning.
- With zero snapshot holds the command reconciles prior provider holds away cleanly; `--dry-run` performs zero network calls and reports the exact adds/removes plan. The command is direct-only (`--daemon` returns a clear error).

## Verification

New core tests cover manifest sync uploads and locks, dry-run, idempotent reruns, refusal without an active WORM policy, retrieval-class refusal, ineligible providers, legal-hold add/release reconciliation, missing objects, zero-hold cleanup, and state persistence; CLI tests exercise the JSON and dry-run outputs. Full `limnium-core` and `limnium-cli` suites, clippy, and formatting pass.
