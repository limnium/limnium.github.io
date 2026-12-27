---
title: "LimniFS engine update: faster restores again (v0.3.80)"
description: "v0.3.80: the seekable LMSK v2 extract path skips per-frame BLAKE3 re-hashing (verify paths still verify), match-copy outlining and a worker-pool cap cut extract instructions 1.12–2.18× (wav 2.18×, taxi-csv 1.12×, csv-synthetic 1.14×); wall vs unsquashfs now wav 0.81×, csv-synthetic 0.77×, fits 0.67×, python 1.06×, php 0.99×."
author: "Limnium"
date: 2026-12-20
subjects:
  - Limnium
  - LimniFS
---

Limnium's vaults are LimniFS images. v0.3.80 is the engine's fourth
extract-parity pass. The wire format is unchanged, extraction stays
byte-exact, and `max-ratio` ratios are unchanged (php 8.608%, linux
10.037%, python 20.617%).

## Faster restores

- The seekable LMSK v2 extract path no longer re-hashes per-frame BLAKE3
  commitments — matching every non-seekable codec. `verify`,
  `verify --deep`, `check` and the checked decoders still verify them.
- ZSTD/LZ4 match-copy outlining with 17–32-byte inline copies; csv-xform
  tighter `copy_cell` and fused digit counting.
- Extract driver: per-file batches decode inline while the worker pool
  runs; the pool caps at 4 workers on many-small-file trees; single-slice
  outputs ≥4 MiB use disjoint positioned writes.

Instructions retired (single-thread, v0.3.79 → v0.3.80): taxi-csv 1.12×
(13.19 → 11.77 B), csv-synthetic 1.14×, wav-synthetic **2.18×**,
python 1.01×. Wall speed-up vs `unsquashfs`: whisper-tiny 1.28×,
repetitive 1.71×, resnet50 1.35×, zeros 1.09×, gpt2 1.06×, python 1.06×,
php 0.99×, wav 0.81×, csv-synthetic 0.77×, fits 0.67×, taxi-csv 0.39×.

## What remains

The last extract gaps are structural: python's 1.5× target is below the
4-syscall-per-file filesystem floor, taxi-csv needs a different transform
container (csv-xform's ~680 MB columnar intermediate), and fits needs a
streaming num-xform decode→write path. Details in the issue and
`docs/benchmark-scorecard.md`; live summary at
[www.limnifs.org/performance](https://www.limnifs.org/performance/).
