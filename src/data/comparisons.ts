// Evidence-linked capability comparisons (https://github.com/limnium/limnium.github.io/issues/38).
//
// Every capability row carries both the Limnium evidence link (public docs in
// the limnium/limnium repository) and the competitor's own official
// documentation. The site conformance check fails the build if any comparison
// row lacks an evidence link. Performance claims live on /benchmarks/; these
// pages are capability matrices only.

export type ComparisonVerdict = 'win' | 'parity' | 'gap'

export type CapabilityId =
  | 'local'
  | 'cloud'
  | 'dedup'
  | 'encryption'
  | 'verification'
  | 'worm'
  | 'search'
  | 'restore'
  | 'openfiles'
  | 'platforms'
  | 'packaging'
  | 'source'

export const COMPARISON_UPDATED = '2026-12-29'
export const COMPARISON_CADENCE = 'Reviewed quarterly; update when a linked issue closes.'

const REPO = 'https://github.com/limnium/limnium/blob/main/'
const DOCS = {
  readme: `${REPO}README.md`,
  threat: `${REPO}docs/security/threat-model.md`,
  providers: `${REPO}docs/providers.md`,
  policy: `${REPO}docs/policy.md`,
  search: `${REPO}docs/search.md`,
  universalRestore: `${REPO}docs/universal-restore.md`,
  timeMachine: `${REPO}docs/time-machine.md`,
  release: `${REPO}docs/release.md`,
  benchmarks: `${REPO}bench/results/README.md`,
  issues: 'https://github.com/limnium/limnium/issues',
}

interface Capability {
  id: CapabilityId
  label: string
  limnium: string
  limniumEvidence: string
}

const CAPABILITIES: Capability[] = [
  {
    id: 'local',
    label: 'Local and network targets',
    limnium: 'Local disk, external media, NAS, SMB/WebDAV, SFTP/SSH',
    limniumEvidence: DOCS.readme,
  },
  {
    id: 'cloud',
    label: 'Cloud object storage targets',
    limnium: 'S3-compatible (AWS, B2, R2, MinIO), WebDAV, SFTP, SMB, Dropbox/Google Drive/OneDrive',
    limniumEvidence: DOCS.providers,
  },
  {
    id: 'dedup',
    label: 'Deduplication granularity',
    limnium: 'Sub-file content-defined chunking, vault-wide',
    limniumEvidence: DOCS.readme,
  },
  {
    id: 'encryption',
    label: 'Encryption model',
    limnium: 'Client-side sealed drops, X25519 recipient envelopes, Ed25519 manifest signatures',
    limniumEvidence: DOCS.threat,
  },
  {
    id: 'verification',
    label: 'Integrity verification',
    limnium: 'BLAKE3 verify, frame audit, PoR, signed catalog anchor, transparency witness',
    limniumEvidence: DOCS.threat,
  },
  {
    id: 'worm',
    label: 'WORM and legal holds',
    limnium: 'WORM/Object Lock sync, legal holds, declarative retention policy',
    limniumEvidence: DOCS.policy,
  },
  {
    id: 'search',
    label: 'Search across snapshots',
    limnium: 'limnium find: names, paths, metadata, opt-in content; read-only MCP server',
    limniumEvidence: DOCS.search,
  },
  {
    id: 'restore',
    label: 'Restore paths',
    limnium: 'Random-access file/tree restore, FUSE mount, WebDAV/HTTP, browser portal, Docker volume export',
    limniumEvidence: DOCS.universalRestore,
  },
  {
    id: 'openfiles',
    label: 'Open-file consistency',
    limnium: 'APFS snapshot hook on macOS; live reads on Windows and Linux today',
    limniumEvidence: DOCS.timeMachine,
  },
  {
    id: 'platforms',
    label: 'Platforms',
    limnium: 'macOS, Windows, Linux',
    limniumEvidence: DOCS.readme,
  },
  {
    id: 'packaging',
    label: 'Packaging and signing',
    limnium: 'DMG (ad-hoc signed; notarization pending), Homebrew, deb/rpm, winget/Scoop/Chocolatey, Nix, Flatpak',
    limniumEvidence: DOCS.release,
  },
  {
    id: 'source',
    label: 'Source availability',
    limnium: 'Open source repository (limnium/limnium)',
    limniumEvidence: DOCS.readme,
  },
]

type CompetitorCell = [value: string, verdict: ComparisonVerdict, evidence: string]

export interface ComparisonRow extends Capability {
  competitor: string
  verdict: ComparisonVerdict
  competitorEvidence: string
}

export interface CompetitorComparison {
  slug: string
  name: string
  site: string
  summary: string
  cells: Record<CapabilityId, CompetitorCell>
}

const COMPETITOR_DEFS: CompetitorComparison[] = [
  {
    slug: 'time-machine',
    name: 'Time Machine',
    site: 'https://support.apple.com/mac-help/mh35860/mac',
    summary:
      'Apple’s built-in hourly backup for macOS: hourly local snapshots with daily and weekly thinning, restoring through the Finder timeline.',
    cells: {
      local: ['Local disk, Time Capsule, network SMB', 'parity', 'https://support.apple.com/mac-help/mh35860/mac'],
      cloud: ['No direct cloud object storage; Time Capsule or network volumes only', 'win', 'https://support.apple.com/mac-help/mh35860/mac'],
      dedup: ['File-level hard links and hourly versions; no sub-file dedup', 'win', 'https://support.apple.com/mac-help/mh35860/mac'],
      encryption: ['Encrypted backup volume (FileVault / encrypted disk image); no per-recipient envelopes or signed manifests', 'win', 'https://support.apple.com/mac-help/mh35860/mac'],
      verification: ['Basic backup verification in recent macOS; no Merkle/frame audit, PoR, or parity repair', 'win', 'https://support.apple.com/mac-help/mh35860/mac'],
      worm: ['No WORM, legal hold, or policy retention controls', 'win', 'https://support.apple.com/mac-help/mh35860/mac'],
      search: ['Finder timeline browsing; no cross-snapshot content search', 'win', 'https://support.apple.com/mac-help/mh35860/mac'],
      restore: ['GUI timeline restore and Migration Assistant; no CLI random-access restore or API', 'win', 'https://support.apple.com/mac-help/mh35860/mac'],
      openfiles: ['APFS local snapshots on macOS', 'parity', 'https://support.apple.com/mac-help/mh35860/mac'],
      platforms: ['macOS only', 'win', 'https://www.apple.com/macos/'],
      packaging: ['Built into macOS; signed and notarized by Apple', 'gap', 'https://www.apple.com/macos/'],
      source: ['Closed source (Apple)', 'win', 'https://www.apple.com/macos/'],
    },
  },
  {
    slug: 'restic',
    name: 'restic',
    site: 'https://github.com/restic/restic',
    summary:
      'Open-source, fast, secure backup program with content-defined chunking, a single repository format, and many storage backends.',
    cells: {
      local: ['Local disk, SSH/SFTP, REST server', 'parity', 'https://github.com/restic/restic'],
      cloud: ['S3, Backblaze B2, Azure, Google Cloud Storage, Swift, Rclone and more', 'gap', 'https://github.com/restic/restic'],
      dedup: ['Content-defined chunking per repository', 'parity', 'https://github.com/restic/restic'],
      encryption: ['Client-side AES-256-CTR + Poly1305 with one repository password/key; no recipient envelopes or manifest signing', 'win', 'https://github.com/restic/restic'],
      verification: ['check: structural and data verification; no parity repair, PoR, or transparency witness', 'win', 'https://github.com/restic/restic'],
      worm: ['No built-in WORM or legal holds; relies on remote backend locks', 'win', 'https://github.com/restic/restic'],
      search: ['No cross-snapshot search; list/snapshots only', 'win', 'https://github.com/restic/restic'],
      restore: ['restore latest/path and FUSE mount (restic mount); no browser portal, WebDAV/HTTP serve, or MCP', 'win', 'https://github.com/restic/restic'],
      openfiles: ['Reads live files; no filesystem snapshot session', 'win', 'https://github.com/restic/restic'],
      platforms: ['macOS, Linux, Windows, BSD', 'parity', 'https://github.com/restic/restic'],
      packaging: ['Single binary, Homebrew, distro packages, Docker', 'parity', 'https://github.com/restic/restic'],
      source: ['BSD-2-Clause open source', 'parity', 'https://github.com/restic/restic'],
    },
  },
  {
    slug: 'borg',
    name: 'BorgBackup',
    site: 'https://github.com/borgbackup/borg',
    summary:
      'Deduplicating, compressing, authenticated-encryption backup repository with SSH and local remotes, mountable archives, and append-only mode.',
    cells: {
      local: ['Local repository, SSH remote repository', 'parity', 'https://github.com/borgbackup/borg'],
      cloud: ['SSH/remote repositories; object storage via third-party tooling', 'win', 'https://github.com/borgbackup/borg'],
      dedup: ['Content-defined chunking per repository', 'parity', 'https://github.com/borgbackup/borg'],
      encryption: ['Client-side AES-CTR/ChaCha20 with keyfile or repokey; no recipient envelopes or manifest signing', 'win', 'https://github.com/borgbackup/borg'],
      verification: ['check with --verify-data (full data check); no parity repair, PoR, or transparency witness', 'win', 'https://github.com/borgbackup/borg'],
      worm: ['Append-only repository mode (prevents pruning/deleting)', 'parity', 'https://github.com/borgbackup/borg'],
      search: ['No cross-snapshot search; list and extract only', 'win', 'https://github.com/borgbackup/borg'],
      restore: ['extract and FUSE mount (borg mount); no browser portal, WebDAV/HTTP serve, or MCP', 'win', 'https://github.com/borgbackup/borg'],
      openfiles: ['Reads live files; no filesystem snapshot session', 'win', 'https://github.com/borgbackup/borg'],
      platforms: ['Linux, macOS, BSD; Windows via WSL only', 'win', 'https://github.com/borgbackup/borg'],
      packaging: ['Homebrew, distro packages, standalone binary', 'parity', 'https://github.com/borgbackup/borg'],
      source: ['BSD-3-Clause open source', 'parity', 'https://github.com/borgbackup/borg'],
    },
  },
  {
    slug: 'arq',
    name: 'Arq Backup',
    site: 'https://www.arqbackup.com',
    summary:
      'Commercial backup client for macOS and Windows with client-side encryption, cloud storage targets, and a restore browser.',
    cells: {
      local: ['Local disk and network targets', 'parity', 'https://www.arqbackup.com'],
      cloud: ['S3-compatible, Backblaze B2, Azure, Google Cloud Storage, Glacier, OneDrive and more', 'gap', 'https://www.arqbackup.com'],
      dedup: ['Content-defined chunking per backup plan', 'parity', 'https://www.arqbackup.com'],
      encryption: ['Client-side AES-256 with keychain or standalone keys; no open recipient-envelope or signed-manifest format', 'parity', 'https://www.arqbackup.com'],
      verification: ['Backup verification and repair; no independent PoR or transparency witness', 'parity', 'https://www.arqbackup.com'],
      worm: ['No WORM, legal hold, or policy retention controls', 'win', 'https://www.arqbackup.com'],
      search: ['Search by file name in the backup browser; no cross-snapshot content search or MCP', 'win', 'https://www.arqbackup.com'],
      restore: ['GUI browse/restore and mount backups in Finder; no CLI random-access restore or portal', 'win', 'https://www.arqbackup.com'],
      openfiles: ['Platform snapshot support varies by operating system', 'parity', 'https://www.arqbackup.com'],
      platforms: ['macOS and Windows', 'win', 'https://www.arqbackup.com'],
      packaging: ['Commercial paid app; signed and notarized installers', 'gap', 'https://www.arqbackup.com'],
      source: ['Closed source (commercial)', 'win', 'https://www.arqbackup.com'],
    },
  },
  {
    slug: 'backblaze',
    name: 'Backblaze Computer Backup',
    site: 'https://www.backblaze.com/cloud-backup.html',
    summary:
      'Commercial unlimited online backup with continuous client uploads, version history, and web/app restore.',
    cells: {
      local: ['External drive (extra) and Backblaze B2 cloud', 'parity', 'https://www.backblaze.com/cloud-backup.html'],
      cloud: ['Backblaze B2 only', 'win', 'https://www.backblaze.com/cloud-backup.html'],
      dedup: ['Per-file block uploads; no documented cross-file content-defined dedup controls', 'win', 'https://www.backblaze.com/cloud-backup.html'],
      encryption: ['Server-side encryption by default; optional private encryption key for client-side encryption', 'win', 'https://www.backblaze.com/cloud-backup.html'],
      verification: ['Version history in the cloud; no user-run full verify, parity repair, or PoR', 'win', 'https://www.backblaze.com/cloud-backup.html'],
      worm: ['Version-history retention; no legal holds or WORM controls in the personal tier', 'win', 'https://www.backblaze.com/cloud-backup.html'],
      search: ['File search in the web/app UI; no cross-snapshot content search', 'win', 'https://www.backblaze.com/cloud-backup.html'],
      restore: ['Web download, desktop app, or mailed drive; no CLI random-access restore or portal', 'win', 'https://www.backblaze.com/cloud-backup.html'],
      openfiles: ['Continuous file backup; open-file handling varies by platform', 'parity', 'https://www.backblaze.com/cloud-backup.html'],
      platforms: ['macOS, Windows, Linux', 'parity', 'https://www.backblaze.com/cloud-backup.html'],
      packaging: ['Commercial subscription client; signed installers', 'gap', 'https://www.backblaze.com/cloud-backup.html'],
      source: ['Closed source (commercial)', 'win', 'https://www.backblaze.com/cloud-backup.html'],
    },
  },
]

export const COMPETITORS: CompetitorComparison[] = COMPETITOR_DEFS

export function competitorBySlug(slug: string): CompetitorComparison | undefined {
  return COMPETITORS.find((competitor) => competitor.slug === slug)
}

export function comparisonRows(competitor: CompetitorComparison): ComparisonRow[] {
  return CAPABILITIES.map((capability) => {
    const [competitorValue, verdict, competitorEvidence] = competitor.cells[capability.id]
    return {
      ...capability,
      competitor: competitorValue,
      verdict,
      competitorEvidence,
    }
  })
}

export const COMPARISON_GAPS = [
  {
    label: 'Notarized macOS distribution (#198)',
    url: 'https://github.com/limnium/limnium/issues/198',
  },
  {
    label: 'Windows crash-consistent capture / VSS (#194)',
    url: 'https://github.com/limnium/limnium/issues/194',
  },
  {
    label: 'Linux snapshot sessions — btrfs/ZFS/LVM (#195)',
    url: 'https://github.com/limnium/limnium/issues/195',
  },
  {
    label: 'Native GCS and Azure Blob transports (#206)',
    url: 'https://github.com/limnium/limnium/issues/206',
  },
  {
    label: 'SaaS source connectors — Workspace, Microsoft 365, Nextcloud (#219)',
    url: 'https://github.com/limnium/limnium/issues/219',
  },
  {
    label: 'No mobile app',
    url: 'https://github.com/limnium/limnium/issues',
  },
] as const

export const COMPARISON_BENCHMARKS_URL = '/benchmarks/'
export const COMPARISON_THREAT_MODEL_URL =
  'https://github.com/limnium/limnium/blob/main/docs/security/threat-model.md'
export const COMPARISON_SECURITY_URL = '/security/'
