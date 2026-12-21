---
title: "LimniFS engine update: v0.3.86 — extract pass 9: zstd scratch reuse, worker dir stamping, hash task grouping"
description: "v0.3.86: zstd decoder scratch reuse across blocks, extract driver trims (stack NUL-terminated names, worker-stamped directory identity, no double path joins) and hash-based task grouping (5–40 ms → 0.6–1.9 ms). Python single-thread CPU 0.800 → 0.750 s; wall 0.557 → 0.466 s (1.33× unsquashfs at load ~47)."
author: "Limnium"
date: 2026-12-21
subjects:
  - Limnium
  - LimniFS
---

Limnium's vaults are LimniFS images. v0.3.86 is the engine's ninth
extract-parity pass.

## zstd decoder scratch reuse

Sequence FSE tables reuse the slot's existing `Vec` storage across blocks
instead of allocating per block; the Huffman lookup table is rebuilt in
place; the Huffman weights, weight-FSE table and decoded-literals buffer
live in a per-frame scratch reused across blocks.

## Extract walk + driver trims

No double path join per file; the seen-inode map stores a task index;
short file names are NUL-terminated in a stack buffer (no per-file
`CString` allocation); inline metadata is taken without copying it; and
the worker finishing a directory's file group stamps that directory's
identity through the open handle it already holds.

## Hash task grouping

Per-parent-directory groups are built with one hash lookup per file
instead of sorting by repeated `Path::parent()` comparisons:
**5–40 ms → 0.6–1.9 ms** on the python tree.

## Numbers

| metric | v0.3.85 | v0.3.86 |
|---|---:|---:|
| python single-thread CPU | 0.800 s | **0.750 s** |
| python instructions | 5.276 B | **5.018 B** (0.95×) |
| python wall at load ~47 | 0.557 s | **0.466 s** (unsquashfs 0.620 s → **1.33×**) |

All 12 catalog datasets remain at or below unsquashfs single-thread
instruction counts. The remaining python 1.5× wall target is bounded by
APFS per-file extent allocation (both extractors issue the same 4 kernel
ops per file), not by decode.

Full numbers: [www.limnifs.org/performance](https://www.limnifs.org/performance/)
and `docs/benchmark-scorecard.md`.
