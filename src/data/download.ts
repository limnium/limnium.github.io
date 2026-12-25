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
    title: 'Ad-hoc signed; notarization pending',
    body: 'The 0.1.0 app and DMG carry an ad-hoc signature: no Apple Developer ID or notarization secrets are configured in the repository yet, so Gatekeeper needs right-click → Open on first launch. Every release publishes SHA256SUMS and build-provenance attestations alongside the DMG.',
  },
]

export const VERIFY_STEPS = [
  {
    title: 'Check the checksum',
    body: 'Download SHA256SUMS from the same GitHub release next to the DMG, then run this in that folder:',
    code: 'shasum -a 256 -c SHA256SUMS',
  },
  {
    title: 'Check the app signature',
    body: 'After dragging Limnium to Applications, confirm the ad-hoc code signature is intact (a Developer ID signature that Gatekeeper accepts automatically comes with notarization):',
    code: 'codesign --verify --deep --strict --verbose=2 /Applications/Limnium.app',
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
    body: `Automatic update checks are opt-out. The signed app embeds the Sparkle 2.11.0 updater runtime and reads its feed from Info.plist (${RELEASES.appcast}); downloads and installs remain user-confirmed. No placeholder feed or signed release is published here. Until a signed appcast is published, Check for Updates… opens the GitHub releases page, and builds without the embedded runtime make no automatic update requests.`,
  },
]

export const PLATFORM_ARTIFACTS = [
  {
    platform: 'Linux',
    title: 'Linux x86_64 and aarch64',
    artifacts: 'limnium-X.Y.Z-<arch>-linux.tar.gz and optional limnium_X.Y.Z_<deb-arch>.deb',
    body: 'Built by the release workflow from the same GPUI app source: CLI, limniumd, the GPUI app when built, README, a sample systemd user unit, and inner SHA256SUMS. The app renders through Vulkan on Wayland or X11. Linux artifacts are unsigned; verify with SHA256SUMS-linux and the GitHub Actions build provenance.',
    code: `tar -xzf limnium-X.Y.Z-x86_64-linux.tar.gz
cd limnium-X.Y.Z-x86_64-linux
install -Dm0755 bin/limnium ~/.local/bin/limnium
install -Dm0755 bin/limniumd ~/.local/bin/limniumd
install -Dm0755 bin/limnium-app ~/.local/bin/limnium-app   # when present
limnium daemon install`,
  },
  {
    platform: 'Windows',
    title: 'Windows x86_64 (CLI, daemon, desktop app)',
    artifacts: 'limnium-X.Y.Z-x86_64-windows.zip',
    body: 'Built by the release workflow: limnium.exe, limniumd.exe, limnium-app.exe, README, and inner SHA256SUMS, plus an optional WiX MSI when candle.exe/light.exe are available. The desktop app speaks named-pipe IPC and includes the Win32 notification-area tray; the Service Control Manager installer is supported. Windows artifacts are unsigned; verify with SHA256SUMS-windows and the GitHub Actions build provenance.',
    code: `Expand-Archive limnium-X.Y.Z-x86_64-windows.zip
Get-FileHash -Algorithm SHA256 limnium-X.Y.Z-x86_64-windows.zip
.\\limnium.exe daemon install`,
  },
]

export const WHATS_NEW_COMMANDS = [
  {
    cmd: 'limnium ai config --endpoint http://127.0.0.1:11434/v1/chat/completions --model llama3.1',
    note: 'Point the opt-in assistant at any OpenAI-compatible endpoint — local Ollama/LM Studio over loopback HTTP, or a remote HTTPS gateway. API keys stay as env: / file: references.',
  },
  {
    cmd: 'limnium ai duplicates --path ~/Pictures --dry-run --json',
    note: 'Redacted request preview with zero network calls; live runs review duplicate clusters under the Trust law and never delete.',
  },
  {
    cmd: 'limnium ai organize plan ~/Downloads --plan-out ~/organize-plan.json --json',
    note: 'Validated move plan with a canonical plan_id; then ai organize apply --confirm <plan_id> (pre-organize vault snapshot by default) and ai organize undo.',
  },
  {
    cmd: 'limnium space junk --path ~/Downloads --min-age-days 30 --large-bytes 100MB',
    note: 'Read-only smart junk scan (cache, temp, logs, stale installers, old large files, empty entries); --plan-out feeds the confirmed cleanup flow.',
  },
  {
    cmd: 'limnium duplicates monitor --json',
    note: 'One-shot tick of the opt-in recurring duplicates monitor; the daemon raises duplicates_found alerts for new clusters and never deletes.',
  },
  {
    cmd: 'limnium recovery bundle --to /Volumes/RECOVERY-KIT',
    note: 'Self-contained recovery kit with binaries, runbook, plan, SHA256SUMS, restore.sh, and restore.ps1; limnium recovery verify checks every digest.',
  },
  {
    cmd: 'limnium device import ~/Library/Application\\ Support/MobileSync/Backup/<UDID> --tag iphone --verify sample',
    note: 'Snapshot a Finder/iTunes iOS backup into your vault and byte-verify a restore sample (or --full). Encrypted backups stay opaque.',
  },
  {
    cmd: 'limnium photos backup ~/Pictures/Photos\\ Library.photoslibrary',
    note: 'Snapshot a Photos library; limnium photos export restores the whole library or only originals/ with a verification report.',
  },
  {
    cmd: 'limnium setup --local',
    note: 'Local-only preset: vault, common sources, 1-hour RPO, GFS retention defaults, and health notifications.',
  },
  {
    cmd: 'limnium schedule --pause',
    note: 'Pause scheduled snapshot cycles (limnium schedule --resume restarts them); manual backups still run. In the packaged macOS app the menu-bar extra offers Pause/Resume, Open Limnium, and Back Up Now, and new alerts post native macOS notifications.',
  },
]
