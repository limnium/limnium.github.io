---
title: "LimniFS engine update: v0.3.82 — faster max-ratio create (optimal-parser knobs)"
description: "v0.3.82: max-ratio enables omnizip-lzma 0.21.135's greedy_match_len 40 / skip_insert_stride 2 — a 4 MiB linux-source slice ~1.2× faster at +0.205 pp ratio, byte-deterministic."
author: "Limnium"
date: 2026-12-20
subjects:
  - Limnium
  - LimniFS
---

Limnium's vaults are LimniFS images. v0.3.82 is a write-side step for
the max-ratio create budget (#386).

## Optimal-parser knobs from omnizip-lzma 0.21.135

Two new opt-in `LzmaOptions` fields (upstream omnizip-rs #863) are wired
through `CodecTunables` / `XzTunables` and enabled for `max-ratio`:

- **`greedy_match_len 40`** — short-circuit the optimal parser's DP to
  a greedy decision once the longest match/rep reaches 40 bytes.
- **`skip_insert_stride 2`** — insert every second skipped position into
  the BT4 match finder.

Defaults (0) reproduce 0.21.133 byte-for-byte; the new settings are
deterministic.

4 MiB linux-source slice (16 MiB dict, lc 4, pb 0, nice_match 64):

| knobs | ratio | delta | wall |
|---|---:|---:|---:|
| base (0, 0) | 13.3608% | — | 46.7 / 34.9 s |
| greedy 40, stride 2 | 13.5662% | +0.205 pp | 32.5 / 31.6 s |

Output round-trips byte-identically; the ratio cost is inside the
#386 ≤1 pp budget. The ≤3× balanced-time target stays open (the
optimal parse alone is several times the balanced instruction budget).

Full numbers: [www.limnifs.org/performance](https://www.limnifs.org/performance/)
and `docs/benchmark-scorecard.md`.
