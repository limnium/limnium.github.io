---
title: "Signed catalog anchor: tamper-evident catalog listings and rollback detection"
description: "Limnium adds a signed catalog anchor (catalog.anchor.json) and limnium anchor show|sign|verify: Ed25519 attestation of the catalog head, fresh/ahead/rollback/modified classification, and offsite-anchor verification that catches a rolled-back catalog and local anchor together."
author: "Limnium"
date: 2026-12-24
subjects:
  - Limnium
  - Security
  - Integrity
---

## Why a catalog anchor

Signed snapshots sign each thin manifest (`snapshots/<manifest>.sig`, Ed25519 over the manifest digest, signer pinned in `keys/signers.json`), so tampered or substituted snapshot content is rejected. The catalog itself — `catalog.json`, the plaintext list of snapshot rows — was still mutable state: an attacker with write access to the vault could delete rows or replay an older catalog, hiding newer snapshots even though every manifest was signed.

The signed catalog anchor closes that gap. It records the BLAKE3 digest of `catalog.json`, the snapshot count, and the highest sequence number at signing time in a canonical payload, signs it with the vault's Ed25519 signing identity (the same `.limsig` bundle format as manifest signatures), and pins the signer in `keys/signers.json`.

- **Automatic on signed snapshots**: every `limnium backup --signing-key …` (and daemon schedule signing) writes `<vault>/catalog.anchor.json` right after the catalog commit.
- **Automatic on prune when configured**: `limnium prune` re-anchors the catalog when a signing key is configured (`daemon.json` / policy `signing_key`), so a legitimate prune does not look like a rollback.
- **Authenticated counts**: the signature covers the whole anchor payload, not just the digest, so editing `snapshots`, `max_seq`, or `created_ms` invalidates it.

## `limnium anchor show | sign | verify`

- `limnium anchor show` prints the local anchor document.
- `limnium anchor sign [--signing-key PEM] [--out FILE]` signs the current catalog head (defaulting to the configured signing key) and can write a copy for offsite storage.
- `limnium anchor verify [--file FILE]` verifies the anchor signature against the pinned trusted signers and compares it with the live catalog, classifying the state as:

| status | meaning |
|---|---|
| `fresh` | current `catalog.json` bytes match the anchor digest |
| `ahead` | the catalog advanced past the anchor (newer snapshots since signing) |
| `rollback` | the catalog is behind the anchor — older listings replayed or snapshots removed without re-anchoring |
| `modified` | the catalog differs from the anchor without being behind it |

A failing `verify` (invalid or untrusted signature, `rollback`, or `modified`) exits non-zero. Because an attacker who controls the vault can roll back the local anchor together with the catalog, copy the anchor offsite (`--out <file>`) and verify it with `limnium anchor verify --file <offsite-anchor.json>`: a replayed catalog and local anchor are then detected against the anchor held outside the attacker's reach.

```sh
limnium backup ~/Documents --signing-key signer.pem --json
limnium anchor sign --signing-key signer.pem --out offsite-anchor.json --json
limnium anchor verify --file offsite-anchor.json --json
```

## Verification

New core tests cover a fresh anchor on a signed snapshot, rollback detection against an offsite copy, `modified` and `ahead` states, tampered signatures, untrusted signers, unsigned anchors, missing catalogs, and prune auto re-anchoring; CLI tests cover the `show`/`sign`/`verify` round trip, rollback exit codes, text output, and the missing-signing-key error. Full `limnium-core` and `limnium-cli` suites, clippy, and formatting pass.
