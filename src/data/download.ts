import { RELEASES } from '~/data/site'

export const SYSTEM_REQUIREMENTS = [
  {
    label: 'System',
    title: 'macOS 14 Sonoma or later',
    body: 'Limnium.app targets macOS 14.0 and later. The CLI and daemon also build from source on macOS, Linux, and Windows.',
  },
  {
    label: 'Architecture',
    title: 'Universal binary',
    body: 'One app bundle for Apple silicon (arm64) and Intel (x86_64) Macs, with no Rosetta translation required.',
  },
  {
    label: 'Trust',
    title: 'Signed and notarized',
    body: 'The app and the DMG are signed with a Developer ID and notarized/stapled. Every release publishes SHA256SUMS alongside the DMG.',
  },
]

export const VERIFY_STEPS = [
  {
    title: 'Check the checksum',
    body: 'Download SHA256SUMS from the same GitHub release next to the DMG, then run this in that folder:',
    code: 'shasum -a 256 -c SHA256SUMS',
  },
  {
    title: 'Check Gatekeeper and notarization',
    body: 'After dragging Limnium to Applications, confirm that macOS accepts the signed, notarized app:',
    code: 'spctl -a -t exec -vv /Applications/Limnium.app',
  },
  {
    title: 'Run the app self-test',
    body: 'The bundle ships a headless smoke test that checks Info.plist, app resources, and the bundled CLI helpers:',
    code: '/Applications/Limnium.app/Contents/MacOS/Limnium --self-test',
  },
  {
    title: 'Check the bundled CLI helper',
    body: 'The limnium CLI and limniumd daemon ship in Contents/Helpers inside the app bundle:',
    code: '/Applications/Limnium.app/Contents/Helpers/limnium --version',
  },
]

export const SECURITY_POINTS = [
  {
    title: 'Air-gapped by default',
    body: 'The default build makes no network calls for local vault operations (snapshot, restore, verify, prune). Network and cloud features are opt-in, the engine is format-only, and there is no external telemetry.',
  },
  {
    title: 'Keys stay yours',
    body: 'Encryption is client-side: a 32-byte vault master key wraps per-recipient envelopes, and manifests are Ed25519-signed. Vaults, keys, and daemon configuration live under ~/.limnium by default.',
  },
  {
    title: 'Uninstall never touches vaults',
    body: 'Homebrew’s zap removes only app caches, preferences, and saved state. It never touches ~/.limnium, vaults, keys, or identity files.',
  },
  {
    title: 'Updates are opt-out',
    body: `Automatic update checks are opt-out. Until the Sparkle runtime is embedded, Check for Updates… opens the GitHub releases page and the app makes no automatic update requests. The signed appcast feed is planned at ${RELEASES.appcast}; no placeholder feed is published here.`,
  },
]
