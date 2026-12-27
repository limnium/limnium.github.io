---
title: "LimniFS engine update: v0.3.81 — CSV payload v2 and streaming FITS restores"
description: "v0.3.81: csv-xform v2 (CXF2) compact column streams and a payload-codec byte cut taxi-csv extract instructions 11.77 → 4.64 B (wall 0.39× → 0.87× vs unsquashfs) and shrink the taxi-csv balanced image 19.82% → 16.42%; streaming num-xform makes fits-synthetic 1.4× faster than unsquashfs."
author: "Limnium"
date: 2026-12-20
subjects:
  - Limnium
  - LimniFS
---

Limnium's vaults are LimniFS images. v0.3.81 is the engine's fifth
extract-parity pass.

## CSV columns, compact: `CXF2`

The csv-xform codec now writes a `CXF2` payload: the smallest compact
column stream per column (const; dictionary u8/u16/bit-packed;
fixed-width; u8-length strings; canonical datetime with packed day index
and seconds-of-day) plus a payload-codec byte (raw / LZ4 / ZSTD). The
reader accepts both `CXF1` and `CXF2`; the spec is in limnifs/spec (#38).

Taxi-csv: balanced image 74.68 MB (19.82%) → **61.91 MB (16.42%)**;
extract instructions 11.77 B → **4.64 B**; wall vs `unsquashfs` 0.39× →
**0.87×** (CPU 1.13×).

## Streaming FITS restores

`decode_be16_to_file` fuses plane decode, prefix sum, re-interleave and
parallel positioned writes straight to the output file. fits-synthetic is
now **1.4×** faster than `unsquashfs` (0.030 s vs 0.042 s over five runs).

## Also

- Extract driver: single-slice streaming seam, parallel directory
  identity stamps, per-parent-directory LPT file groups (php 1.25× wall).
- python: 1.08× wall — now decode-bound (syscall CPU at parity).

Full numbers: [www.limnifs.org/performance](https://www.limnifs.org/performance/)
and `docs/benchmark-scorecard.md`.
