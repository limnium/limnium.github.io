---
title: "LimniFS engine update: v0.3.85 — csv-xform decode and seekable-drop streaming"
description: "v0.3.85: a CXF2 decode rewrite (outlined fills, raw-pointer loops, 8x8 byte transpose, table-driven datetime) cuts taxi-csv extract instructions 4.64 → 2.97 B (0.74× unsquashfs); seekable-drop streaming takes wav-synthetic to 0.97×. All 12 catalog datasets are now at or below unsquashfs instruction counts."
author: "Limnium"
date: 2026-12-21
subjects:
  - Limnium
  - LimniFS
---

Limnium's vaults are LimniFS images. v0.3.85 is the engine's eighth
extract-parity pass.

## csv-xform decode (CXF2)

- Outlined per-column fill helpers (`fill_ints`, `fill_strings`,
  `fill_dict`, `fill_datetime`) with a compile-time delimiter width and
  hoisted dictionary-room check; raw-pointer fill loops.
- i64 delta-transpose columns: 8×8 byte transpose, fused row-length
  accounting, bit-length digit counting, inlined integer renderer.
- Table-driven datetime rendering over a sliding 64-bit window.

## Seekable drop streaming

`decompress_append` decodes zstd frames straight into the output buffer;
a sequential append path covers single-thread callers and containers
≤ 64 MiB; `decode_seekable_to_file` streams whole-drop seekable
containers straight to the extract file.

## Results (single-thread instructions retired)

| dataset | v0.3.84 | v0.3.85 | unsquashfs | new/unsq |
|---|---:|---:|---:|---:|
| taxi-csv (CXF2) | 4.643 B | **2.970 B** | 3.995 B | **0.74×** |
| csv-synthetic (fresh CXF2) | 0.413 B | **0.264 B** | 0.298 B | **0.89×** |
| csv-synthetic (prebuilt CXF1) | 0.429 B | **0.283 B** | 0.301 B | **0.94×** |
| wav-synthetic | 0.093 B | **0.072 B** | 0.074 B | **0.97×** |

All 12 catalog datasets are now at or below `unsquashfs` instruction
counts; wav-synthetic also beats `unsquashfs` on wall
(0.013/0.016 s vs 0.016/0.019 s min/median). Byte/mode/mtime-exact
round-trips verified on 8 bench images.

Full numbers: [www.limnifs.org/performance](https://www.limnifs.org/performance/)
and `docs/benchmark-scorecard.md`.
