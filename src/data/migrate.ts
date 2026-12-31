// Migration sources for /migrate/.
//
// Phase 1 restic, phase 2 Borg 1.x, phase 3 Time Machine (#205). Readers are
// pure Rust and open existing stores read-only; `--into-vault` copies a
// snapshot into the vault as a normal Limnium snapshot.

export interface MigrationSource {
  id: 'tm' | 'restic' | 'borg'
  /** Product name shown as the card heading (untranslated). */
  name: string
  /** Unlocalised terminal snippet: attach, browse and import. */
  commands: string
}

export const MIGRATION_SOURCES: MigrationSource[] = [
  {
    id: 'tm',
    name: 'Time Machine',
    commands: `# inspect, attach read-only, then import a snapshot into the vault
limnium import time-machine --repo /Volumes/TimeMachine
limnium import time-machine --repo /Volumes/TimeMachine --attach --name old-tm
limnium ls time-machine:2026-12-29-130000.backup --path Users/me/Documents
limnium find notes --snapshot time-machine:2026-12-29-130000.backup
limnium import time-machine --repo /Volumes/TimeMachine --into-vault --tag time-machine`,
  },
  {
    id: 'restic',
    name: 'restic',
    commands: `# inspect, attach read-only, then copy a snapshot into the vault (dedup)
limnium import restic --repo /backups/restic --password-ref env:RESTIC_PASSWORD
limnium import restic --repo /backups/restic --password-ref env:RESTIC_PASSWORD --attach
limnium ls restic:c8d71d41 --path private/tmp/project/docs
limnium restore restic:08171dca --path private/tmp/project/docs --to ./docs
limnium import restic --repo /backups/restic --password-ref env:RESTIC_PASSWORD --into-vault --tag restic`,
  },
  {
    id: 'borg',
    name: 'Borg 1.x',
    commands: `# inspect, attach read-only, then copy an archive into the vault (dedup)
limnium import borg --repo /backups/borg --password-ref env:BORG_PASSPHRASE
limnium import borg --repo /backups/borg --password-ref env:BORG_PASSPHRASE --attach
limnium ls borg:cd6851b5 --path docs
limnium restore borg:cd6851b5 --path docs --to ./docs
limnium import borg --repo /backups/borg --password-ref env:BORG_PASSPHRASE --into-vault --tag borg`,
  },
]

export const MIGRATION_STEPS = ['migrate.steps.1', 'migrate.steps.2', 'migrate.steps.3']

export const MIGRATION_CAVEATS = ['migrate.caveats.1', 'migrate.caveats.2', 'migrate.caveats.3']

export const MIGRATION_DOCS_URL = 'https://github.com/limnium/limnium/blob/main/docs/migration.md'
