// Storage providers and backup sources for /providers/.
//
// Names are product names and stay untranslated; descriptions and feature
// lists come from the locale catalogs.

export interface ProviderRow {
  /** Unlocalised product or protocol name. */
  name: string
  /** i18n key holding the one-line description. */
  descriptionKey: string
  /** Stable anchor id for the row. */
  id: string
}

export const DESTINATION_PROVIDERS: ProviderRow[] = [
  { id: 's3', name: 'S3-compatible', descriptionKey: 'providers.row.s3' },
  { id: 'gcs', name: 'Google Cloud Storage', descriptionKey: 'providers.row.gcs' },
  { id: 'azure', name: 'Azure Blob Storage', descriptionKey: 'providers.row.azure' },
  { id: 'webdav', name: 'WebDAV', descriptionKey: 'providers.row.webdav' },
  { id: 'sftp', name: 'SFTP/SSH', descriptionKey: 'providers.row.sftp' },
  { id: 'smb', name: 'SMB2/3', descriptionKey: 'providers.row.smb' },
  { id: 'oauth', name: 'Dropbox · Google Drive · OneDrive', descriptionKey: 'providers.row.oauth' },
  { id: 'local', name: 'Local disk & NAS', descriptionKey: 'providers.row.local' },
]

export const SAAS_SOURCES: ProviderRow[] = [
  { id: 'workspace', name: 'Google Workspace', descriptionKey: 'providers.saas.workspace' },
  { id: 'm365', name: 'Microsoft 365', descriptionKey: 'providers.saas.m365' },
  { id: 'nextcloud', name: 'Nextcloud', descriptionKey: 'providers.saas.nextcloud' },
]

export const TRANSPORT_ITEMS = [
  'providers.transport.1',
  'providers.transport.2',
  'providers.transport.3',
  'providers.transport.4',
]

export const PROVIDER_CAVEATS = [
  'providers.caveats.1',
  'providers.caveats.2',
  'providers.caveats.3',
  'providers.caveats.4',
]

export const PROVIDER_DOCS_URL = 'https://github.com/limnium/limnium/blob/main/docs/providers.md'
export const SAAS_SOURCES_DOC_URL = 'https://github.com/limnium/limnium/blob/main/docs/saas-sources.md'
