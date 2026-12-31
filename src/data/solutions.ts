// Audience and use-case paths for the /solutions/ section.
//
// Every audience page is rendered from the same view and key layout:
//   solutions.<slug>.heading | lead | caption | limits
//   solutions.<slug>.pain.1..3 | does.1..4 | proof.1..3
//   solutions.<slug>.title | card (shared with the home page and index)
//
// Copy strings that matter use the "Title — body" shape so the page can
// render a heading and a paragraph from one translated string.

export type SolutionSlug = 'personal' | 'developers' | 'teams' | 'regulated' | 'preservation'

export interface SolutionAudience {
  slug: SolutionSlug
  /** Glyph used in the index card and the page header. */
  glyph: string
  /** Competitor slug from `~/data/comparisons` for the "Compare with" CTA. */
  compareProduct: string
  /** Unlocalised terminal snippet shown in the readout plate. */
  snippet: string
}

export const SOLUTION_AUDIENCES: SolutionAudience[] = [
  {
    slug: 'personal',
    glyph: '◍',
    compareProduct: 'time-machine',
    snippet: `limnium init
limnium backup ~/Pictures --tag photos
limnium snapshots
limnium find "invoice" --content
limnium restore 3 --path Pictures/2026 --to ~/Restored`,
  },
  {
    slug: 'developers',
    glyph: '⌘',
    compareProduct: 'restic',
    snippet: `limnium init --vault /srv/vault
limnium backup /var/lib/libvirt/images --profile balanced --tag vms
limnium restore 12 --export qcow2 --to ./vm.qcow2
limnium export nbd --snapshot 12 --listen 127.0.0.1:10809
limnium verify --deep --repair
limnium provider sync --providers minio --dry-run`,
  },
  {
    slug: 'teams',
    glyph: '⬡',
    compareProduct: 'backblaze',
    snippet: `limnium policy validate
limnium policy plan --years 3 --growth 100GB
limnium hold add 41 42 --json
limnium drill --sample 1 --json
limnium compliance report --period 90d --sign --markdown report.md
limnium --vault /srv/vault serve token add --label reader-docs \\
  --snapshot 42 --path-prefix docs --expires-in-hours 24`,
  },
  {
    slug: 'regulated',
    glyph: '◇',
    compareProduct: 'arq',
    snippet: `limnium key generate --pq --out alice-pq.id
limnium key rotate --pq --identity alice-pq.id --recipient <pub>
limnium keys bind --to enclave --identity alice.id
limnium verify --deep --repair
limnium por challenge --sample 4 --frames 8 --out challenge.json
limnium export run --to /Volumes/OFFSITE --rotate 2 --verify sample`,
  },
  {
    slug: 'preservation',
    glyph: '❖',
    compareProduct: 'borg',
    snippet: `limnium import time-machine --repo /Volumes/TimeMachine --attach --name old-tm
limnium import restic --repo /backups/restic --password-ref env:RESTIC_PASSWORD --into-vault
limnium import borg --repo /backups/borg --password-ref env:BORG_PASSPHRASE --attach
limnium find '*.tif' --snapshot restic:08171dca --path archive
limnium restore 7 --export qcow2 --to ./archive.qcow2
limnium verify --deep --repair`,
  },
]

/** The numbered list of copy items for one audience page. */
export function solutionItems(slug: SolutionSlug, group: 'pain' | 'does' | 'proof'): string[] {
  const count = group === 'does' ? 4 : 3
  return Array.from({ length: count }, (_, i) => `solutions.${slug}.${group}.${i + 1}`)
}

/** Split a "Title — body" copy string into its heading and paragraph. */
export function splitLead(value: string): { title: string; body: string } {
  const separator = ' — '
  const index = value.indexOf(separator)
  if (index === -1) return { title: value, body: '' }
  return { title: value.slice(0, index), body: value.slice(index + separator.length) }
}
