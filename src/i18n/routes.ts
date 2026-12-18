import { DEFAULT_LOCALE, LOCALES, type Locale } from './config'

/**
 * Canonical, unprefixed route paths for the shared page set. English lives at
 * these paths; every other locale is served under `/<locale>` plus the path.
 */
export const PAGE_ROUTES = {
  home: '/',
  about: '/about/',
  download: '/download/',
  docs: '/docs/',
  gettingStarted: '/docs/getting-started/',
  features: '/features/',
  benchmarks: '/benchmarks/',
  privacy: '/privacy/',
  terms: '/terms/',
  blog: '/blog/',
} as const

export type PageRouteKey = keyof typeof PAGE_ROUTES

export const NAV_ROUTES: ReadonlyArray<{ key: PageRouteKey; labelKey: string }> = [
  { key: 'features', labelKey: 'nav.features' },
  { key: 'benchmarks', labelKey: 'nav.benchmarks' },
  { key: 'docs', labelKey: 'nav.docs' },
  { key: 'download', labelKey: 'nav.download' },
  { key: 'about', labelKey: 'nav.about' },
  { key: 'blog', labelKey: 'nav.news' },
]

/** Normalize a pathname to a leading and trailing slash form (`/docs/`). */
export function normalizePath(path: string): string {
  const pathname = (path.split(/[?#]/)[0] || '/').trim()
  const withLeading = pathname.startsWith('/') ? pathname : `/${pathname}`
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`
}

/**
 * Remove a non-default locale prefix from a pathname. `/de/about/` becomes
 * `/about/`; English paths are returned unchanged.
 */
export function stripLocale(pathname: string): string {
  const normalized = normalizePath(pathname)
  for (const locale of LOCALES) {
    if (locale === DEFAULT_LOCALE) continue
    if (normalized === `/${locale}/`) return '/'
    if (normalized.startsWith(`/${locale}/`)) {
      return normalized.slice(1 + locale.length)
    }
  }
  return normalized
}

/** Build the localized URL for a canonical route path. */
export function localePath(locale: Locale, routePath: string = '/'): string {
  const route = normalizePath(routePath)
  if (locale === DEFAULT_LOCALE) return route
  return route === '/' ? `/${locale}/` : `/${locale}${route}`
}
