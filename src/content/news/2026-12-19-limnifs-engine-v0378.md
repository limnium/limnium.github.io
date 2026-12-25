---
title: "LimniFS engine update: faster restores and faster backups again (v0.3.78)"
description: "The engine's second speed pass: in-tree zstd sequence/literal decoders and a fast XXH64 checksum cut restore decode instructions up to 3.1× (fits-synthetic at unsquashfs parity), and a macOS bulk directory survey with a Fastest metadata tier takes the 100k-file backup from 4.63 s to 2.92 s wall median."
author: "Limnium"
date: 2026-12-19
subjects:
  - Limnium
  - LimniFS
---

Limnium's vaults are LimniFS images. v0.3.78 is the engine's second
speed pass on the two rows that were still behind after v0.3.77:
restore (extract) decode and the many-small-file backup path. Vault
ratios at `max-ratio` are unchanged — php 8.608%, linux 10.037%,
python 20.617%, all beating `tar+xz-6`.

## Faster restores

The remaining extract cost was inside the zstd decoder. v0.3.78 adds
in-tree equivalents for the hot paths, pinned byte-for-byte against the
reference decoder by differential tests: a fused sequence decode +
execute loop with an inlined reverse bit reader, a compact Huffman
literal lookup, and an unrolled XXH64 frame checksum. csv-xform now does
a single-pass column parse and num-xform a chunked-iterator re-interleave.

| Dataset | instructions before → after | speed-up |
|---|---:|---:|
| taxi-csv | 27.19 B → **15.71 B** | 1.73× |
| csv-synthetic | 0.958 B → **0.523 B** | 1.83× |
| fits-synthetic | 1.548 B → **0.499 B** | 3.10× |
| wav-synthetic | 0.408 B → **0.208 B** | 1.96× |
| python | 7.14 B → **6.12 B** | 1.17× |

fits-synthetic is now at instruction parity with `unsquashfs`
(0.499 B vs 0.546 B); extraction is byte-exact.

## Faster backups of many small files

On macOS the survey now enumerates directories with `getattrlistbulk(2)`
— one syscall per batch (~1,000 entries: name + lstat data) instead of
one `fstatat` per file — and reads inline payloads with `openat` relative
to the directory fd. Metadata blobs ≥ 16 MiB in the zstd Fast band
compress at `Fastest` (2.03 s → 0.20 s CPU on the 100k tree's 112 MB
blob), and the metadata hash runs through parallel BLAKE3.

100k-file / 105 MB tree, `balanced`: wall median 4.63 s → **2.92 s**
(load 60–130), user CPU 2.52 s → 0.66 s, instructions −55%, output
deterministic and `verify --deep` clean. (The php balanced image pays
+0.47 pp for the metadata tier.)

## Still open

The max-ratio ≤ 3× balanced create target stays blocked on encoder
speed — filed upstream as
[omnizip/omnizip-rs#856](https://github.com/omnizip/omnizip-rs/issues/856).
Full numbers: [www.limnifs.org/performance](https://www.limnifs.org/performance/)
and `docs/benchmark-scorecard.md`.
