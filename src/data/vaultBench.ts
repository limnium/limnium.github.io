// Curated end-to-end vault benchmark snapshot for the website (#199).
//
// Source of truth: limnium/limnium bench/results/2026-12-16.json
// (GitHub Actions bench workflow run 49729703466, artifact
// bench_limnium.md, curated to structured rows). Reproduce with:
//   cargo build --release -p limnium-cli && python3 bench/vault-bench.py

export const VAULT_BENCH_DATE = '2026-12-16'

export const VAULT_BENCH_RESULTS_URL =
  'https://github.com/limnium/limnium/blob/main/bench/results/2026-12-16.json'

export const VAULT_BENCH_README_URL =
  'https://github.com/limnium/limnium/blob/main/bench/results/README.md'

export const VAULT_BENCH_REPRO_COMMAND =
  'cargo build --release -p limnium-cli && python3 bench/vault-bench.py'

export type VaultVerdict = 'win' | 'parity' | 'gap'

export interface VaultPhaseRow {
  tool: string
  coldBackup: string
  incremental5: string
  incrementalDelta: string
  prune: string
  verify: string
  restoreLatest: string
  coldStored: string
  ratio: string
  note?: string
}

export interface VaultVerdictRow {
  metric: string
  limnium: string
  best: string
  verdict: VaultVerdict
  note: string
}

/** Per-tool end-to-end vault phases (256 MiB synthetic corpus, 5 mutation rounds). */
export const VAULT_PHASE_ROWS: VaultPhaseRow[] = [
  {
    tool: 'limnium',
    coldBackup: '1.19 s',
    incremental5: '1.21 s',
    incrementalDelta: '3.78 MiB',
    prune: '0.05 s',
    verify: '0.18 s',
    restoreLatest: '0.62 s',
    coldStored: '128.12 MiB',
    ratio: '2.00x',
    note: 'single-file restore (snapshot 1): 0.02 s',
  },
  {
    tool: 'restic 0.20.0',
    coldBackup: '1.87 s',
    incremental5: '3.66 s',
    incrementalDelta: '5.15 MiB',
    prune: '0.70 s',
    verify: '0.63 s',
    restoreLatest: '1.53 s',
    coldStored: '128.04 MiB',
    ratio: '2.00x',
  },
  {
    tool: 'borg 1.4.5',
    coldBackup: '37.04 s',
    incremental5: '178.11 s',
    incrementalDelta: '4.94 MiB',
    prune: '70.80 s',
    verify: '35.78 s',
    restoreLatest: '36.27 s',
    coldStored: '128.07 MiB',
    ratio: '2.00x',
  },
  {
    tool: 'kopia 0.23.1',
    coldBackup: '1.06 s',
    incremental5: '1.30 s',
    incrementalDelta: '6.32 MiB',
    prune: '—',
    verify: '—',
    restoreLatest: '—',
    coldStored: '129.06 MiB',
    ratio: '1.98x',
    note: 'prune, verify and restore not measured in this run',
  },
]

/** Honest win / parity / gap verdict rows against the best measured tool. */
export const VAULT_VERDICTS: VaultVerdictRow[] = [
  {
    metric: 'Cold backup',
    limnium: '1.19 s',
    best: '1.06 s (kopia)',
    verdict: 'gap',
    note: 'Limnium is ~12% slower than kopia on the cold first backup.',
  },
  {
    metric: '5 incremental backups (total)',
    limnium: '1.21 s',
    best: '1.30 s (kopia)',
    verdict: 'win',
    note: 'Fastest measured: restic 3.66 s, borg 178.11 s.',
  },
  {
    metric: 'Incremental upload (5 rounds)',
    limnium: '3.78 MiB',
    best: '4.94 MiB (borg)',
    verdict: 'win',
    note: 'Smallest incremental bytes: restic 5.15 MiB, kopia 6.32 MiB.',
  },
  {
    metric: 'Full verify',
    limnium: '0.18 s',
    best: '0.63 s (restic)',
    verdict: 'win',
    note: 'borg 35.78 s; kopia not measured.',
  },
  {
    metric: 'Prune (keep latest 3)',
    limnium: '0.05 s',
    best: '0.70 s (restic)',
    verdict: 'win',
    note: 'borg 70.80 s; kopia not measured.',
  },
  {
    metric: 'Restore latest',
    limnium: '0.62 s',
    best: '1.53 s (restic)',
    verdict: 'win',
    note: 'borg 36.27 s; kopia not measured. Single-file restore: 0.02 s.',
  },
  {
    metric: 'Cold stored size',
    limnium: '128.12 MiB',
    best: '128.04 MiB (restic)',
    verdict: 'parity',
    note: 'Within 0.1%: limnium 128.12 MiB, borg 128.07 MiB, kopia 129.06 MiB.',
  },
]
