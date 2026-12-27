import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'
import tailwindcss from '@tailwindcss/vite'

const locales = ['en', 'de', 'es', 'fr', 'it', 'ja', 'ko', 'pt', 'ru', 'zh-Hans', 'zh-Hant']

// The LimniFS engine 0.3.73–0.3.86 update notes were folded into the
// 2026-12-28 digest. Each former URL, in every locale, redirects to the entry
// for its version in the digest's per-version list.
const ENGINE_DIGEST = '2026-12-28-limnifs-engine-0-3-73-0-3-86-release-train'
const FOLDED_ENGINE_NOTES = {
  '2026-12-19-limnifs-engine-v0377': 'v0-3-73', // covers v0.3.73–v0.3.77
  '2026-12-19-limnifs-engine-v0378': 'v0-3-78',
  '2026-12-19-limnifs-engine-v0379': 'v0-3-79',
  '2026-12-20-limnifs-engine-v0380': 'v0-3-80',
  '2026-12-20-limnifs-engine-v0381': 'v0-3-81',
  '2026-12-20-limnifs-engine-v0382': 'v0-3-82',
  '2026-12-20-limnifs-engine-v0383': 'v0-3-83',
  '2026-12-20-limnifs-engine-v0384': 'v0-3-84',
  '2026-12-21-limnifs-engine-v0385': 'v0-3-85',
  '2026-12-21-limnifs-engine-v0386': 'v0-3-86',
}

// The December 2026 Limnium app wave was folded into five digests. Each former
// URL, in every locale, redirects to the anchor for its subject in the digest
// that carries it — never a 404.
const APP_DIGEST = {
  recovery: '2026-12-28-limnium-0-1-0-recovery-integrity',
  providers: '2026-12-28-providers-pure-rust-transports',
  desktops: '2026-12-28-desktop-platforms-packages',
  ai: '2026-12-28-ai-assistant-policy-engine',
  space: '2026-12-28-space-duplicates-cleanup',
}
const FOLDED_APP_POSTS = {
  '2026-12-25-limnium-0-1-0-released': [APP_DIGEST.recovery, 'release-0-1-0'],
  '2026-12-24-signed-catalog-anchor-rollback-detection': [APP_DIGEST.recovery, 'catalog-anchor'],
  '2026-12-23-worm-manifest-sync-provider-legal-holds': [APP_DIGEST.recovery, 'worm-sync'],
  '2026-12-22-domain-media-ai-streaming-holds': [APP_DIGEST.recovery, 'recovery-media'],
  '2026-12-19-beyond-time-machine-icloud': [APP_DIGEST.recovery, 'recovery-kits'],
  '2026-12-20-smb-fuse-mtls-ssh-certs': [APP_DIGEST.providers, 'smb-fuse-mtls'],
  '2026-12-19-oauth-quicklook-heic-avif': [APP_DIGEST.providers, 'oauth'],
  '2026-12-19-pure-rust-https-linux-ci-packages': [APP_DIGEST.providers, 'https'],
  '2026-12-19-windows-app-tray-sftp-all-media-codecs': [APP_DIGEST.desktops, 'windows-app'],
  '2026-12-19-native-notifications-menu-bar': [APP_DIGEST.desktops, 'macos-notifications'],
  '2026-12-22-policy-ai-spotlight': [APP_DIGEST.ai, 'ai-streaming'],
  '2026-12-20-final-sota-polish-ai-qa-mtls-ssh-certs-hdr': [APP_DIGEST.ai, 'ai-qa'],
  '2026-12-20-ai-console-serve-tls-keychain-advanced-sftp': [APP_DIGEST.ai, 'ai-daemon-gui'],
  '2026-12-18-limnium-ai-enabled': [APP_DIGEST.ai, 'ai-opt-in'],
  '2026-12-19-recycle-bin-linux-tray-media-formats': [APP_DIGEST.space, 'native-trash'],
  '2026-12-18-daisydisk-gemini-exceeded': [APP_DIGEST.space, 'space-explorer'],
}
const FOLDED_TARGETS = [
  ...Object.entries(FOLDED_ENGINE_NOTES).map(([slug, anchor]) => [
    slug,
    `${ENGINE_DIGEST}/#${anchor}`,
  ]),
  ...Object.entries(FOLDED_APP_POSTS).map(([slug, [digest, anchor]]) => [
    slug,
    `${digest}/#${anchor}`,
  ]),
]
const foldedRedirects = Object.fromEntries(
  FOLDED_TARGETS.flatMap(([slug, target]) =>
    locales.map((locale) => {
      const prefix = locale === 'en' ? '' : `/${locale}`
      return [`${prefix}/blog/${slug}`, `${prefix}/blog/${target}`]
    }),
  ),
)

export default defineConfig({
  // Collapse whitespace to a single space (pre-7 behavior) instead of
  // JSX-style removal, which glued text to adjacent inline elements.
  compressHTML: true,
  site: 'https://www.limnium.org',
  i18n: {
    defaultLocale: 'en',
    locales,
    routing: { prefixDefaultLocale: false },
  },
  redirects: foldedRedirects,
  integrations: [
    sitemap({
      i18n: {
        defaultLocale: 'en',
        locales: Object.fromEntries(locales.map((locale) => [locale, locale])),
      },
    }),
  ],
  vite: { plugins: [tailwindcss()] },
})
