---
title: "LimniFS engine 0.3.73–0.3.86: smaller vaults, faster restores, and the extract passes"
description: "Fourteen LimniFS engine releases (v0.3.73–v0.3.86) moved max-ratio vaults past tar+xz-6 on all three source-tree corpora, took restore instruction counts to unsquashfs parity across the 12-dataset catalog in the extract passes 3 through 9, shipped the CXF2 CSV payload and streaming FITS restores, and verified the 100k-file create target at 1.93 s median."
author: "Limnium"
date: 2026-12-28
publishedAt: "2026-12-28T03:16:29+08:00"
subjects:
  - Limnium
  - LimniFS
---

Between 17 and 21 December the LimniFS engine shipped fourteen releases,
v0.3.73 through v0.3.86. Ten update notes covered the span on this site; they
are now folded into this digest, and each former URL redirects to its entry
in the per-version list at the end of this page.

The through-line is one stretch of work measured two ways. At the start of
the train, `max-ratio` lost to `tar+xz-6` on all three source-tree corpora;
by v0.3.76 it beat it on all three. In parallel, the extract path was
reworked in a numbered series of parity passes — the changelog's third
through ninth — until, at v0.3.85, all twelve datasets in the benchmark
catalog sat at or below the single-thread instruction count of
`unsquashfs`. The same stretch produced the CXF2 CSV payload, a streaming
FITS restore path, a verified 100k-file create target, and one silently
lossy correctness bug that `verify --deep` caught.

All figures below are the engine's scorecard numbers
(`docs/benchmark-scorecard.md`), recorded on the benchmark corpora named in
each row; instruction counts are single-thread unless the line says
otherwise. Per-release detail lives in the
[engine changelog](https://github.com/limnifs/limnifs/blob/main/CHANGELOG.md)
and the
[compare view, v0.3.72 → v0.3.86](https://github.com/limnifs/limnifs/compare/limni-v0.3.72...limni-v0.3.86).

## Smaller vaults: max-ratio overtakes tar+xz-6

Four releases walked the `max-ratio` profile past the xz reference.
v0.3.73 reordered the codec tournament so xz preset 5 runs first with a 40%
short-circuit — a group xz compresses to ≤40% skips the zstd-19 pass, while
high-entropy binary groups such as model weights still compare both codecs —
taking php 9.795% → 9.353% and linux 11.618% → 10.817%. v0.3.74 moved the
metadata blob from xz preset 1 to preset 5 and ran its compression on a
worker thread concurrently with the solid-group pass: php 9.016%, linux
10.637%. v0.3.75 raised `nice_match` to 64: php 8.739% and linux 10.263%,
both now ahead of `tar+xz-6`. v0.3.76 added `lc 4` / `pb 0`, 32 MiB solid
groups (was 16 MiB) and a high-entropy compressibility probe (python 21.80%
→ 20.83%, rescuing 112 STORE drops on 6.04 MB of python input) to close the
last corpus.

The result at v0.3.77:

| Corpus | Baseline | v0.3.77 | tar+xz-6 |
|---|---:|---:|---:|
| php source tree | 9.834% | **8.608%** | 8.80% |
| linux source tree | 11.622% | **10.037%** | 10.35% |
| python source tree | 27.61% | **20.617%** | 20.67% |

Model weights are at parity or better (gpt2 83.68% vs 83.69%, resnet50
92.55% vs 92.51%). The same wave turned the solid-group pass into one
work-stealing parallel pass with byte-identical output: linux `max-ratio`
create wall median 174.8 s → 101.0 s at load 45–85, ratio unchanged.

### A correctness fix verify --deep found

Deep verification of the python corpus caught 5 of 127 drops whose content
hash did not match: FLAC-routed WAV drops were storing only PCM, losing the
WAV container (RIFF header, LIST/INFO chunks) on decode. From v0.3.76 FLAC
payloads carry an `LFL1` container envelope (container prefix and trailing
bytes plus PCM length), are padded to whole 256-sample blocks, and pass a
decode round-trip self-check before any payload is accepted; `verify --deep`
on python is clean (69/69 drops). The root cause is an omnizip-flac
partition-order bug — the picker could choose an order that does not divide
a partial block, truncating the last frame — filed upstream as
[omnizip/omnizip-rs#831](https://github.com/omnizip/omnizip-rs/issues/831).

## The extract passes: 3 through 9, and the zstd decoder

Restore speed was the other half. v0.3.77 and v0.3.78 were two speed waves;
the numbered passes begin at v0.3.79, and the changelog identifies v0.3.79
as the third, v0.3.80 the fourth, v0.3.81 the fifth, v0.3.84 the sixth,
v0.3.85 the eighth and v0.3.86 the ninth.

v0.3.77 opened with structure: a zero-copy slice seam (STORE drops borrow
straight from the slab mapping), a decode-ahead pipeline for files of ≥64
slices, a fast ZSTD frame driver with slice-copy sequence execution (3–5× on
match-heavy payloads), parallel num-xform plane decode and a fast csv-xform
column decode. Extract CPU came out roughly 1.2–2.3× faster across the
catalog, at or above `unsquashfs` for the model-weight and dedup shapes.

v0.3.78 replaced the hot path of the zstd decoder with in-tree equivalents
pinned byte-for-byte against the reference decoder by differential tests — a
fused sequence decode and execute loop with an inlined reverse bit reader, a
compact Huffman literal lookup, and an unrolled XXH64 frame checksum — and
made csv-xform's column parse single-pass and num-xform's re-interleave
chunked.

| Dataset | instructions before → after | speed-up |
|---|---:|---:|
| taxi-csv | 27.19 B → **15.71 B** | 1.73× |
| csv-synthetic | 0.958 B → **0.523 B** | 1.83× |
| fits-synthetic | 1.548 B → **0.499 B** | 3.10× |
| wav-synthetic | 0.408 B → **0.208 B** | 1.96× |
| python | 7.14 B → **6.12 B** | 1.17× |

fits-synthetic reached instruction parity with `unsquashfs` (0.499 B vs
0.546 B).

The third pass (v0.3.79) added an in-tree LZ4 block decoder, ZSTD decode
trims (output capacity hint, multi-frame single buffer, padded sequence
tables, in-tree Huffman weight reader, local repeat offsets), a csv-xform
streaming fill with a 3–4 digit fast path, and an extract-driver diet:
per-directory `openat` grouping, create-with-mode open with a single
combined `fsetattrlist` identity stamp on macOS, single-slice direct writes
and a scoped worker pool. Instructions retired from v0.3.78 to v0.3.79
ranged from 1.11× (fits-synthetic) to 3.46× (gpt2); extract wall was above
`unsquashfs` parity on whisper-tiny (1.30×), repetitive (1.60×), zeros
(1.26×), gpt2 (1.63×), resnet50 (1.46×) and php (1.39×). The same release
carried omnizip-lzma 0.21.133's faster BT4 match-finder walk, byte-identical:
linux `max-ratio` instructions 3.225e12 → 2.721e12 (1.19×) with ratio and
image size unchanged.

The fourth pass (v0.3.80) stopped the seekable LMSK v2 extract path
re-hashing per-frame BLAKE3 commitments (it now matches every non-seekable
codec; `verify`, `verify --deep`, `check` and the checked decoders still
verify them), outlined match copies to 17–32 bytes, and capped the worker
pool at 4 on many-small-file trees. Instructions retired from v0.3.79 to
v0.3.80: taxi-csv 13.19 B → 11.77 B (1.12×), csv-synthetic 1.14×,
wav-synthetic 2.18×, python 1.01×. Wall against `unsquashfs`: whisper-tiny
1.28×, repetitive 1.71×, resnet50 1.35×, zeros 1.09×, gpt2 1.06×, python
1.06×, php 0.99×, wav 0.81×, csv-synthetic 0.77×, fits 0.67×, taxi-csv
0.39×. The release named the three remaining gaps as structural: python's
1.5× target sits below the 4-syscall-per-file filesystem floor, taxi-csv
needed a different transform container, and FITS needed a streaming
decode-to-write path.

The fifth pass (v0.3.81) built that FITS path and the CXF2 CSV payload
(below). The sixth (v0.3.84) rewrote the zstd sequence and literal hot loop —
per-block FSE tables built inline into exact-size stack-scratch entries,
static predefined table slices, inline single-entry RLE tables, a 2-state
interleaved FSE weight decoder, a fixed `1 << 11` Huffman lookup table and a
shifted-window 4-symbol decode loop with one miss check per group — raised
the small-file worker cap to 8, and reverted a fused per-slice `pwrite` path
that had regressed the single-file corpora (gpt2 0.23 s → 0.77 s, resnet50
0.054 → 0.128 s, whisper-tiny 0.24 → 0.33 s). Python extract went 1.328 s →
0.811 s minwall (1.64×) in a quiet run; gpt2 minwall 0.41 → 0.23 s.

The eighth pass (v0.3.85) rewrote CXF2 decode and added seekable-drop
streaming, which is the point at which **all 12 catalog datasets reach or
beat `unsquashfs` on single-thread instructions** — taxi-csv 2.970 B (0.74×
of unsquashfs), csv-synthetic 0.264 B (0.89×), wav-synthetic 0.072 B
(0.97×), with wav also ahead on wall (0.013/0.016 s vs 0.016/0.019 s
min/median). The ninth pass (v0.3.86) reused zstd decoder scratch across
blocks, trimmed the extract walk (stack NUL-terminated names, no double path
join, worker-stamped directory identity through an open handle), and grouped
per-parent-directory tasks with one hash lookup per file instead of repeated
`Path::parent()` comparisons — 5–40 ms → 0.6–1.9 ms on the python tree.
Python single-thread CPU 0.800 → 0.750 s; wall 0.557 → 0.466 s against
`unsquashfs` 0.620 s (1.33× at load ~47). The remaining 1.5× target is
bounded by APFS per-file extent allocation — both extractors issue the same
four kernel operations per file — not by decode.

## CSV payload v2, and the regression the ratio gate caught

v0.3.81 replaced the csv-xform payload with `CXF2` (codec 0x25): the
smallest compact column stream per column (constant; dictionary u8/u16/
bit-packed; fixed-width; u8-length strings; canonical datetime with a packed
day index and seconds-of-day) plus a payload-codec byte (raw / LZ4 / ZSTD).
Readers accept both `CXF1` and `CXF2`; the container is documented in
limnifs/spec (#38). Taxi-csv's balanced image fell from 74.68 MB (19.82%) to
61.91 MB (16.42%), its extract instructions from 11.77 B to 4.64 B, and its
wall from 0.39× to 0.87× of `unsquashfs` (CPU 1.13×).

Then the nightly ratio gate caught a regression. CXF2 had picked each
column's stream by raw byte size, and on csv-synthetic a segment's `id`
values all have six digits, so the fixed-width stream (6 bytes per row) beat
the 8-byte delta-plus-transpose lanes — a decimal text stream compresses far
worse than delta lanes. v0.3.83 fixed the selection: canonical-integer
columns now choose between delta+transpose, the dictionary stream and
fixed-width by a Fastest-band ZSTD trial compression of each candidate body,
while non-integer columns keep the raw-size choice that shrank taxi-csv.

| csv-synthetic profile | baseline | v0.3.81 | v0.3.83 |
|---|---:|---:|---:|
| balanced | 0.074% | 6.7447% | 0.0742% |
| competitive | 0.074% | 6.7447% | 0.0742% |
| max-ratio-fast | 0.074% | 2.2344% | 0.0307% |

taxi-csv balanced stayed byte-identical to v0.3.81 (61,916,327 bytes,
16.43%). The v0.3.85 decode rewrite then took taxi-csv from 4.643 B to
2.970 B of instructions and the fresh-CXF2 csv-synthetic from 0.413 B to
0.264 B.

## Streaming FITS restores

At v0.3.80, fits-synthetic was still 0.67× of `unsquashfs` on wall — one of
the three gaps the release called structural. v0.3.81
added `decode_be16_to_file`, which fuses plane decode, prefix sum,
re-interleave and parallel positioned writes straight into the output file;
fits-synthetic came out 1.4× faster than `unsquashfs` (0.030 s vs 0.042 s
over five runs). Its instruction side had already reached parity at v0.3.78
(0.499 B vs 0.546 B).

## The create path and the 100k-file target

The write-side work in this train sits on issue #385's 100k-file target and
#386's max-ratio create budget.

v0.3.77 cleared per-file syscall overhead — zero-copy stat path, inline
prefetch folded into the survey, parallel directory-grouped inline hashing,
bounded rayon worker sizing, lazy dictionary training with a 1 MiB floor.
The 100k-file / 105 MB tree at `balanced` went from 11.87 s to 6.37 s wall
median (1.86×), the 50k tiny-files tree from 4.41 s to 3.54 s, output
byte-identical. v0.3.78 added a macOS bulk survey on `getattrlistbulk(2)`
(one syscall per batch of about 1,000 entries) with `openat` inline
prefetch, a `Fastest`-band metadata tier for blobs ≥16 MiB (2.0 s → 0.2 s
CPU on the 100k tree's 112 MB blob), and parallel BLAKE3 for the metadata
hash: wall median 4.63 s → 2.92 s, instructions −55%, user CPU 2.52 s →
0.66 s. The metadata tier costs php's balanced image +0.47 pp. v0.3.79 then
verified the target on the official v0.3.78 binary: five runs at load 86
gave 1.83–2.06 s wall, **median 1.93 s** against the ≤2.5 s target, while
`mksquashfs` took 105–108 s on the same tree (54–56× slower).

v0.3.82 is a first step on the separate max-ratio create budget (#386):
`max-ratio` enables omnizip-lzma 0.21.135's `greedy_match_len 40` and
`skip_insert_stride 2`. On a 4 MiB linux-source slice (16 MiB dictionary,
`lc 4`, `pb 0`, `nice_match 64`):

| knobs | ratio | delta | wall |
|---|---:|---:|---:|
| base (0, 0) | 13.3608% | — | 46.7 / 34.9 s |
| greedy 40, stride 2 | 13.5662% | +0.205 pp | 32.5 / 31.6 s |

The output round-trips byte-identically and the ratio cost sits inside the
issue's ≤1 pp budget. The ≤3× balanced-time target stays open, blocked on
encoder speed upstream
([omnizip/omnizip-rs#856](https://github.com/omnizip/omnizip-rs/issues/856)).

## What to adopt

If you are on anything older than v0.3.86, the end of the train is the
release to take: it carries all the ratio wins, the extract work and the
`verify --deep` correctness fix. Two behaviour notes before you move. A
vault written by v0.3.81 or later may carry CXF2 CSV payloads, so its reader
must be v0.3.81 or newer; older vaults stay readable because the reader
accepts both CXF1 and CXF2. And because the FLAC/WAV bug was silent — a
content-hash mismatch, not a crash — run `verify --deep` on vaults written
before v0.3.76, the check that found it; v0.3.76 and later write the
container envelope and pass it on the python corpus 69/69.

For the numbers behind any single row, the
[engine changelog](https://github.com/limnifs/limnifs/blob/main/CHANGELOG.md)
records each release, the
[compare view](https://github.com/limnifs/limnifs/compare/limni-v0.3.72...limni-v0.3.86)
shows the code, and
[www.limnifs.org/performance](https://www.limnifs.org/performance/) carries
the scorecard summary.

## The releases, v0.3.73 to v0.3.86

- <span id="v0-3-73"></span>**0.3.73** — 2026-12-17 — `max-ratio`: xz preset 5 runs first with a 40% short-circuit
- <span id="v0-3-74"></span>**0.3.74** — 2026-12-18 — `max-ratio`: metadata blob at xz preset 5, overlapped with the solid-group pass
- <span id="v0-3-75"></span>**0.3.75** — 2026-12-18 — `max-ratio`: `nice_match 64` puts php and linux ahead of `tar+xz-6`
- <span id="v0-3-76"></span>**0.3.76** — 2026-12-18 — all three source corpora beat `tar+xz-6`; FLAC payload envelope fixes the WAV round-trip; high-entropy probe
- <span id="v0-3-77"></span>**0.3.77** — 2026-12-19 — extract wave (zero-copy, decode-ahead), small-file create diet, work-stealing solid groups
- <span id="v0-3-78"></span>**0.3.78** — 2026-12-19 — in-tree zstd sequence and literal decoders, XXH64, bulk macOS survey, Fastest metadata tier
- <span id="v0-3-79"></span>**0.3.79** — 2026-12-19 — extract pass 3: LZ4 decoder, zstd and openat diet; omnizip-lzma 0.21.133; 100k-file target verified (1.93 s median)
- <span id="v0-3-80"></span>**0.3.80** — 2026-12-20 — extract pass 4: skip per-frame BLAKE3 on seekable extract, match-copy outlining, worker cap
- <span id="v0-3-81"></span>**0.3.81** — 2026-12-20 — extract pass 5: CXF2 CSV payload v2 and streaming FITS restores
- <span id="v0-3-82"></span>**0.3.82** — 2026-12-20 — `max-ratio` optimal-parser knobs (`greedy_match_len 40`, `skip_insert_stride 2`)
- <span id="v0-3-83"></span>**0.3.83** — 2026-12-20 — csv-xform integer columns chosen by trial compression (fixes the CXF2 `id`-column regression)
- <span id="v0-3-84"></span>**0.3.84** — 2026-12-20 — extract pass 6: zstd seq/lit hot loop, worker cap 8, fused pwrite reverted
- <span id="v0-3-85"></span>**0.3.85** — 2026-12-21 — extract pass 8: CXF2 decode rewrite, seekable-drop streaming; all 12 datasets at or below unsquashfs instructions
- <span id="v0-3-86"></span>**0.3.86** — 2026-12-21 — extract pass 9: zstd scratch reuse, worker directory stamping, hash task grouping
