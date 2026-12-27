---
title: "LimniFS engine update: v0.3.79 — extract pass 3, faster LZMA, 100k-file create target verified"
description: "v0.3.79 adds an in-tree LZ4 decoder, tighter ZSTD and csv-xform decode, and an openat/identity extract diet (instructions up to 3.5× lower); omnizip-lzma 0.21.133 brings a byte-identical 1.19× faster BT4 walk; and the 100k-file create target is verified at 1.93 s median."
author: "Limnium"
date: 2026-12-19
subjects:
  - Limnium
  - LimniFS
---

Limnium's vaults are LimniFS images. v0.3.79 is the engine's third
extract-parity pass plus the omnizip-lzma 0.21.133 bump. `max-ratio`
ratios are unchanged — php 8.608%, linux 10.037%, python 20.617%, all
beating `tar+xz-6`.

## Faster restores

- In-tree LZ4 block decoder (`codec::lz4_fast`) with slice copies and
  inline fixed-size copies, plus shared 1–16 byte copy helpers.
- ZSTD decode: output capacity hint, multi-frame single buffer, padded
  sequence tables, in-tree Huffman weight reader, local repeat offsets.
- csv-xform: single-range streaming fill and a 3–4 digit render fast path.
- Extract driver: per-directory `openat` grouping, create-with-mode open
  with a single combined `fsetattrlist` identity stamp on macOS,
  single-slice direct writes and a scoped worker pool.

Instructions retired (single-thread, v0.3.78 → v0.3.79): taxi-csv 1.20×,
csv-synthetic 1.15×, fits-synthetic 1.11×, whisper-tiny 1.66×, repetitive
2.57×, python 1.31×, gpt2 3.46×, resnet50 1.89×, php 1.19×. Wall speed-up
vs `unsquashfs` is now above parity on whisper-tiny (1.30×), repetitive
(1.60×), zeros (1.26×), gpt2 (1.63×), resnet50 (1.46×) and php (1.39×).

## Faster LZMA

omnizip-lzma 0.21.133 carries the upstream faster BT4 match-finder walk
(byte-identical output) plus opt-in `block_size` / `depth` knobs: linux
`max-ratio` instructions drop 3.225e12 → 2.721e12 (1.19×), ratio 10.037%
and 139,880,050 B image unchanged.

## 100k-file create target verified

The official v0.3.78 binary on the 100k-file / 105 MB tree: five runs at
load 86 → wall 1.83–2.06 s, **median 1.93 s** (target ≤2.5 s);
`mksquashfs` takes 105–108 s (54–56× slower).

Full numbers: [www.limnifs.org/performance](https://www.limnifs.org/performance/)
and `docs/benchmark-scorecard.md`.
