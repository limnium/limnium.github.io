---
title: "LimniFS engine update: v0.3.83 — csv-xform integer column trial-compression fix"
description: "v0.3.83 fixes a CXF2 csv-xform regression the nightly ratio gate caught: csv-synthetic balanced 6.74% → 0.0742%, max-ratio-fast 2.23% → 0.031%; taxi-csv unchanged at 16.43%."
author: "Limnium"
date: 2026-12-20
subjects:
  - Limnium
  - LimniFS
---

Limnium's vaults are LimniFS images. v0.3.83 fixes a csv-xform
compression regression in the CXF2 payload.

## What the nightly ratio gate caught

After v0.3.81 the nightly benchmark scorecard flagged csv-synthetic:

```
balanced   6.74%  vs baseline 0.07%
competitive 6.74% vs baseline 0.07%
max-ratio-fast 2.23% vs baseline 0.07%
```

**Cause.** CXF2 picked each column's stream by raw byte size. On
csv-synthetic a segment's `id` values all have 6 digits, so the
fixed-width stream (6 bytes/row) beat the 8-byte delta+transpose lanes —
and a decimal text stream compresses far worse than delta lanes.

**Fix.** Canonical-integer columns now choose between delta+transpose,
the dictionary stream and fixed-width by a Fastest-band ZSTD trial
compression of each candidate body. Non-integer columns keep the
raw-size selection that shrank taxi-csv 19.82% → 16.42%.

| csv-synthetic profile | baseline | v0.3.81 | v0.3.83 |
|---|---:|---:|---:|
| balanced | 0.074% | 6.7447% | 0.0742% |
| competitive | 0.074% | 6.7447% | 0.0742% |
| max-ratio-fast | 0.074% | 2.2344% | 0.0307% |

taxi-csv balanced is byte-identical to v0.3.81 (61,916,327 bytes,
16.43%) — its random location-id columns keep the dictionary encoding.

Full numbers: [www.limnifs.org/performance](https://www.limnifs.org/performance/)
and `docs/benchmark-scorecard.md`.
