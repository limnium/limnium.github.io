---
title: "LimniFS engine update: v0.3.84 — extract pass 6: zstd seq/lit hot loop and worker tuning"
description: "v0.3.84: a zstd sequence/literal hot-loop rewrite (inline FSE tables, shifted-window 4-symbol Huffman loop) and a small-file worker cap of 8 cut python extract wall 1.33 s → 0.81 s (1.64×) in a quiet A/B; php neutral; the fused pwrite path is reverted after a single-file regression."
author: "Limnium"
date: 2026-12-20
subjects:
  - Limnium
  - LimniFS
---

Limnium's vaults are LimniFS images. v0.3.84 is the engine's sixth
extract-parity pass.

## zstd sequence / literal hot loop

- Per-block FSE tables built inline into exact-size entries (stack
  scratch, no intermediate vectors), static predefined table slices,
  inline single-entry RLE tables, a 2-state interleaved FSE weight
  decoder.
- Fixed `1 << 11` Huffman lookup table (bounds check gone) and a
  shifted-window 4-symbol decode loop with one miss check per group.

## Extract driver

- Small-file trees use up to 8 workers (was 4).
- `LIMNI_TIMING` env-gated phase timing.

## Reverted: fused per-slice pwrite

A fused path for multi-slice files with ≤1 MiB slices regressed the
single-file corpora (gpt2 0.23 s → 0.77 s, resnet50 0.054 → 0.128 s,
whisper-tiny 0.24 → 0.33 s) — one `pwrite` per small slice replaced the
decode-ahead pipeline's coalesced 1 MiB `BufWriter` writes. v0.3.84
drops it.

## Numbers

| metric | base | v0.3.84 |
|---|---:|---:|
| python minwall, quiet run (load ~34) | 1.328 s | **0.811 s** (1.64×) |
| python 8-rep min / med (load ~65) | 0.504 / 0.607 s | **0.364 / 0.521 s** |
| gpt2 minwall | 0.41 s | 0.23 s |
| resnet50 minwall | 0.051 s | 0.043 s |

All eight bench images extract byte/mode/mtime-exact; extractperf gates
pass. #383 stays open for the remaining few-ms gaps (csv-synthetic, wav)
and the taxi-csv wall.

Full numbers: [www.limnifs.org/performance](https://www.limnifs.org/performance/)
and `docs/benchmark-scorecard.md`.
