// Curated snapshot of the LimniFS benchmark scorecard for the website.
//
// Full methodology and every measurement:
//   https://github.com/limnifs/limnifs/blob/main/docs/benchmark-scorecard.md

export const SCORECARD_URL =
  'https://github.com/limnifs/limnifs/blob/main/docs/benchmark-scorecard.md'

export const BENCH_REPO_URL = 'https://github.com/limnifs/limnifs/tree/main/limnifs-bench'

/** Date of the numbers shown on this page (latest re-measurements). */
export const MEASURED_AT = '2026-12-18'

export type Verdict = 'win' | 'parity' | 'gap' | 'tie'

export interface RatioRow {
  dataset: string
  profile: string
  /** LimniFS compression ratio (%), lower is better. */
  limnifs: string
  /** Best non-LimniFS compression ratio (%). */
  competitor: string
  /** Tool that produced `competitor`. */
  tool: string
  verdict: Verdict
  note?: string
}

/** Compression ratio — best LimniFS profile vs the best competitor per dataset. */
export const RATIO_ROWS: RatioRow[] = [
  { dataset: 'php source tree', profile: 'max-ratio', limnifs: '8.61%', competitor: '8.80%', tool: 'tar+xz-6', verdict: 'win' },
  { dataset: 'linux source tree', profile: 'max-ratio', limnifs: '10.04%', competitor: '10.35%', tool: 'tar+xz-6', verdict: 'win' },
  { dataset: 'python source tree', profile: 'max-ratio', limnifs: '20.62%', competitor: '20.67%', tool: 'tar+xz-6', verdict: 'win' },
  { dataset: 'gpt2 weights', profile: 'max-ratio', limnifs: '83.68%', competitor: '83.69%', tool: 'tar+xz-6', verdict: 'win' },
  { dataset: 'resnet50 weights', profile: 'max-ratio', limnifs: '92.55%', competitor: '92.51%', tool: 'tar+xz-6', verdict: 'parity' },
  { dataset: 'whisper-tiny weights', profile: 'max-ratio', limnifs: '45.31%', competitor: '45.27%', tool: 'tar+xz-6', verdict: 'parity' },
  { dataset: 'FITS synthetic', profile: 'max-ratio', limnifs: '25.34%', competitor: '29.47%', tool: 'tar+xz-6', verdict: 'win' },
  { dataset: 'CSV synthetic', profile: 'max-ratio', limnifs: '0.02%', competitor: '2.43%', tool: 'tar+xz-6', verdict: 'win' },
  { dataset: 'WAV synthetic', profile: 'balanced', limnifs: '0.12%', competitor: '0.03%', tool: 'tar+zstd-1', verdict: 'tie' },
  { dataset: 'taxi CSV', profile: 'max-ratio', limnifs: '15.13%', competitor: '11.98%', tool: 'tar+xz-6', verdict: 'gap' },
  {
    dataset: 'tiny-files (50k files)',
    profile: 'max-ratio',
    limnifs: '41.57%',
    competitor: '34.59%',
    tool: 'squashfs-zstd15',
    verdict: 'gap',
    note: 'LimniFS keeps nanosecond mtimes (the corpus has 50k distinct timestamps); at equal second-resolution fidelity it is 13.89% vs 34.59%.',
  },
  { dataset: 'zeros', profile: 'max-ratio', limnifs: '0.00%', competitor: '0.00%', tool: 'every tool', verdict: 'tie' },
  { dataset: 'random', profile: 'max-ratio', limnifs: '100.13%', competitor: '100.00%', tool: 'squashfs', verdict: 'win' },
  { dataset: 'repetitive', profile: 'max-ratio', limnifs: '0.01%', competitor: '0.01%', tool: 'tar+zstd-1', verdict: 'tie' },
]

export interface ThroughputRow {
  dataset: string
  limnifsCreate: string
  squashfsCreate: string
  limnifsExtract: string
  unsquashfsExtract: string
}

/** MB/s, balanced profile: LimniFS vs squashfs-zstd15 (create) and unsquashfs (extract). */
export const THROUGHPUT_ROWS: ThroughputRow[] = [
  { dataset: 'php source tree', limnifsCreate: '54', squashfsCreate: '50', limnifsExtract: '83', unsquashfsExtract: '71' },
  { dataset: 'python source tree', limnifsCreate: '75', squashfsCreate: '25', limnifsExtract: '194', unsquashfsExtract: '178' },
  { dataset: 'linux source tree', limnifsCreate: '124', squashfsCreate: '34', limnifsExtract: '153', unsquashfsExtract: '133' },
  { dataset: 'gpt2 weights', limnifsCreate: '778', squashfsCreate: '122', limnifsExtract: '706', unsquashfsExtract: '1893' },
]

export const TOOLS: [string, string][] = [
  ['tar+xz-6', 'tar -cf - | xz -6 — the strongest general-purpose archiver baseline'],
  ['squashfs-zstd15', 'mksquashfs -comp zstd -Xcompression-level 15'],
  ['squashfs', 'mksquashfs -comp zstd at its tuned level'],
  ['dwarfs -l6', 'DwarFS at level 6 (deduplicating filesystem image)'],
  ['erofs', 'EROFS with lz4hc (kernel filesystem image)'],
  ['tar+zstd-1', 'tar -cf - | zstd -1 — the fast archiver baseline'],
]
