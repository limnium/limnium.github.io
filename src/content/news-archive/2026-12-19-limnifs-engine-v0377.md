---
title: "LimniFS engine update: smaller vaults, faster restores, faster backups (v0.3.73–0.3.77)"
description: "Five LimniFS engine releases landed: max-ratio now beats tar+xz-6 on all three source-tree corpora (php 8.61%, linux 10.04%, python 20.62%), restores got a zero-copy path and a fast ZSTD decoder, backups of many-small-file trees run ~1.9× faster, and a FLAC WAV round-trip bug found by verify --deep is fixed."
author: "Limnium"
date: 2026-12-19
subjects:
  - Limnium
  - LimniFS
---

Limnium's vaults are LimniFS images. The engine had a busy week — v0.3.73
through v0.3.77 — and every change translates directly into a smaller,
faster, or more trustworthy vault.

## Smaller vaults

Compression ratios at the `max-ratio` profile now beat `tar+xz-6` on all
three source-tree corpora in the benchmark scorecard:

| Corpus | Baseline | v0.3.77 | tar+xz-6 |
|---|---:|---:|---:|
| php source tree | 9.834% | **8.608%** | 8.80% |
| linux source tree | 11.622% | **10.037%** | 10.35% |
| python source tree | 27.61% | **20.617%** | 20.67% |

That came from xz preset 5 first with a 40% short-circuit, metadata
compressed at xz-5 on a worker thread alongside the solid-group pass,
`nice_match 64` / `lc 4` / `pb 0` tuning, 32 MiB solid groups, and a
compressibility probe that rescues structured high-entropy chunks. Model
weights (gpt2 83.68% vs 83.69%, resnet50 92.55% vs 92.51%) are at parity
or better too.

## Faster restores

Extraction got a zero-copy slice seam (STORE drops borrow straight from
the slab mapping), a decode-ahead pipeline for large files, and a fast
ZSTD sequence executor that replaces the reference byte-at-a-time match
copy — measured ~1.2–2.3× faster CPU across the catalog, at or above
`unsquashfs` for the model-weight and dedup shapes.

## Faster backups of many small files

The create path avoids per-file syscall overhead: directory-relative
stats, inline prefetch folded into the survey, parallel directory-grouped
hashing, bounded worker sizing. A 100k-file / 105 MB tree went from
11.87 s to 6.37 s wall (1.86×); the 50k tiny-files tree from 4.41 s to
3.54 s.

## A correctness fix `verify --deep` found

Running deep verification on the python corpus caught 5 of 127 drops
with content-hash mismatches: FLAC-routed WAV drops were storing only PCM
— the WAV container (RIFF header, LIST/INFO chunks) was lost on decode.
FLAC payloads now carry an `LFL1` container envelope and are padded to
whole 256-sample blocks, with a decode round-trip self-check before any
payload is accepted. `verify --deep` on python is clean (69/69 drops).
(The underlying omnizip-flac partition-order bug is filed upstream:
[omnizip/omnizip-rs#831](https://github.com/omnizip/omnizip-rs/issues/831).)

## Also in the engine

- Solid-group compression is now one work-stealing parallel pass
  (byte-identical output) — linux `max-ratio` create wall drops ~1.7×.
- New `extractperf` and many-small-files `createperf` performance gates
  in CI.
- Full numbers: [www.limnifs.org/performance](https://www.limnifs.org/performance/)
  and `docs/benchmark-scorecard.md`.
