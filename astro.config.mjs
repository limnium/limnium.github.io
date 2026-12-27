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
const foldedRedirects = Object.fromEntries(
  Object.entries(FOLDED_ENGINE_NOTES).flatMap(([slug, anchor]) =>
    locales.map((locale) => {
      const prefix = locale === 'en' ? '' : `/${locale}`
      return [`${prefix}/blog/${slug}`, `${prefix}/blog/${ENGINE_DIGEST}/#${anchor}`]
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
