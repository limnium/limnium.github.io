# Translating the Limnium website

The site supports the same 11 locales as the Limnium app and CLI:

| Code | Language | Catalog |
|---|---|---|
| `en` | English (default) | `src/i18n/locales/en.json` |
| `de` | Deutsch | `src/i18n/locales/de.json` |
| `es` | Español | `src/i18n/locales/es.json` |
| `fr` | Français | `src/i18n/locales/fr.json` |
| `it` | Italiano | `src/i18n/locales/it.json` |
| `ja` | 日本語 | `src/i18n/locales/ja.json` |
| `ko` | 한국어 | `src/i18n/locales/ko.json` |
| `pt` | Português | `src/i18n/locales/pt.json` |
| `ru` | Русский | `src/i18n/locales/ru.json` |
| `zh-Hans` | 简体中文 | `src/i18n/locales/zh-Hans.json` |
| `zh-Hant` | 繁體中文 | `src/i18n/locales/zh-Hant.json` |

English lives at the existing unprefixed URLs (`/`, `/about/`, `/download/`,
`/docs/`, `/docs/getting-started/`, `/features/`, `/privacy/`, `/terms/`,
`/blog/`). Every other locale is served under its prefix on the same shared
route set: `/de/`, `/ja/about/`, `/zh-Hans/download/`, `/de/blog/<slug>/`,
and so on.

## How translation works

- `src/i18n/config.ts` is the locale source of truth: `LOCALES`, native
  labels, `<html lang>` values, Open Graph locale codes, and the
  `localeStaticPaths()` helper used by every `src/pages/[locale]/**` route.
- `src/i18n/routes.ts` holds the shared unprefixed route set (`PAGE_ROUTES`),
  `localePath(locale, routePath)` and `stripLocale(pathname)`.
- `src/i18n/index.ts` loads the JSON catalogs and exposes `t(locale, key,
  vars)`. Lookup is deterministic: a missing or empty key falls back to the
  English catalog, and then to the key name itself. `{placeholder}` tokens are
  interpolated from `vars`.
- `BaseLayout.astro` sets `<html lang>`, canonical, `hreflang` alternates
  (all 11 locales plus `x-default` pointing at English), and passes the locale
  and canonical route to `Header.astro` and `Footer.astro`.
- `Header.astro` and `Footer.astro` use `LanguageSwitcher.astro` to link to
  the same page in every locale.
- `src/pages/[locale]/**` are thin wrappers around `src/views/**`; each view
  takes a `locale` prop and falls back to English content for text not yet in
  the catalog. `src/pages/**` (without a locale prefix) renders the English
  views at the unprefixed URLs.
- `astro.config.mjs` declares the locale list to Astro and to
  `@astrojs/sitemap` so the sitemap includes locale pages and `xhtml:link`
  alternates.
- `dist/404.html` is the single English 404 page; it is `noindex`, has no
  alternates, and does not expose the language switcher (which would point at
  non-existent locale 404 routes).

## Catalog keys

Catalogs are flat JSON objects (`"group.key": "value"`). English is the
reference key set; every locale must contain exactly the same keys. Current
groups:

- `site.*`, `common.*` — site description and layout chrome (skip link,
  theme toggle, menu labels).
- `nav.*` — header navigation.
- `footer.*` — footer tagline, column heads, links, and attribution.
- `meta.*` — page titles and descriptions (used for `<title>`,
  `meta description`, Open Graph, and Twitter cards).
- `home.*` — home hero, badges, CTAs, section headings, and the quickstart
  paragraph.
- `download.*`, `download.js.*` — download page labels, headings, CTAs, and
  the client-side release-status messages (read from `data-i18n-*`
  attributes on the download button).
- `gettingStarted.*` — getting-started labels (table of contents, step
  labels, headings, next-step cards).
- `blog.*` — news page labels.

Long-form page prose (features, about, legal text, article bodies, card
bodies) currently falls back to English. The legal pages (`/privacy/`,
`/terms/`) keep their body text in English as the authoritative version;
their titles and descriptions are localized.

### Placeholders

Some keys contain named placeholders. Every locale must preserve the exact
same placeholder names (the status script checks this):

- `home.lead`, `download.lead` — `{name}` (the bold "Limnium" markup is
  supplied by the view).
- `home.architecture.intro` — `{daemon}`, `{cli}` (code markup supplied).
- `home.quickstart.text` — `{download}`, `{gettingStarted}`, `{build}`,
  `{docs}` (links and code supplied).
- `download.status.initial` — `{dmg}`.
- `download.js.download` — `{version}`.
- `download.js.latest` — `{dmg}`.
- `download.js.latestWithVersion` — `{version}`, `{dmg}`.
- `gettingStarted.step` — `{n}`.

Do not translate placeholder names. Keep the surrounding punctuation natural
for the target language.

## Adding or changing a key

1. Add or edit the key in `src/i18n/locales/en.json` using English source
   text from the existing view.
2. Add the same key to every other file in `src/i18n/locales/` with a real
   translation. Use the English value as fallback only while drafting; do not
   ship empty strings or copy-pasted English placeholders.
3. Use the key in the relevant `src/views/**` component with
   `t(locale, 'your.key')` or `tr('your.key')`.
4. Run the coverage gate from the repository root:

   ```sh
   node scripts/i18n-status.mjs --strict
   # or: npm run i18n:check
   ```

   This exits non-zero on missing/extra locale files, missing/extra keys,
   empty values, or mismatched `{placeholder}` sets. `npm run i18n:status`
   prints the same table without failing.

5. Run the site checks:

   ```sh
   npm run check
   npm run build
   npm run check:conformance
   ```

`npm run build` regenerates all locale routes from the shared route set and
emits the NewsML-G2 feed via `newsmlg2 emit --config spoke.yaml` as before.
`npm run check:conformance` crawls every generated HTML page for broken
internal links, so any new localized link must point at a generated locale
route (use `localePath(locale, routePath)`).

## Adding a locale

1. Add the locale code to `LOCALES` and its native label/`htmlLang`/`ogLocale`
   to `LOCALE_META` in `src/i18n/config.ts`.
2. Add the locale code to the `locales` array in `astro.config.mjs` (Astro
   i18n config and the `@astrojs/sitemap` `i18n.locales` map).
3. Create `src/i18n/locales/<code>.json` by copying `en.json` and
   translating every value, preserving placeholder names and the key order.
4. Run `node scripts/i18n-status.mjs --strict` until it passes.
5. Rebuild. The dynamic `src/pages/[locale]/**` routes, hreflang alternates,
   language switcher, and sitemap entries are generated automatically from
   `LOCALES`; no new route files are required as long as the page belongs to
   `PAGE_ROUTES` or the dynamic blog `[slug]` route.

## Adding a new page route

1. Add the canonical unprefixed path to `PAGE_ROUTES` in
   `src/i18n/routes.ts`.
2. Move the page markup into a view component under `src/views/` that accepts
   `locale?: Locale`; use `localePath(locale, ...)` for every internal link
   and `t(locale, ...)` for localized labels/meta.
3. Create the English wrapper at `src/pages/<path>.astro` passing
   `locale="en"`, and the dynamic locale wrapper under
   `src/pages/[locale]/<path>.astro` using `localeStaticPaths()` and
   `parseLocale(Astro.params.locale)`.
4. Add `meta.<page>.title` / `meta.<page>.description` keys to every catalog.
5. Run the checks above.
