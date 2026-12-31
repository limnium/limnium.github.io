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
  security: '/security/',
  solutions: '/solutions/',
  solutionPersonal: '/solutions/personal/',
  solutionDevelopers: '/solutions/developers/',
  solutionTeams: '/solutions/teams/',
  solutionRegulated: '/solutions/regulated/',
  solutionPreservation: '/solutions/preservation/',
  migrate: '/migrate/',
  providers: '/providers/',
  compare: '/compare/',
} as const

export type PageRouteKey = keyof typeof PAGE_ROUTES

/**
 * Top-level navigation: audience and use-case paths first, then evidence,
 * trust, docs and action. Benchmarks, About, Providers and Migrate live in
 * the footer and compact menu (see SECONDARY_NAV_ROUTES).
 */
export const NAV_ROUTES: ReadonlyArray<{ key: PageRouteKey; labelKey: string }> = [
  { key: 'features', labelKey: 'nav.product' },
  { key: 'solutions', labelKey: 'nav.solutions' },
  { key: 'compare', labelKey: 'nav.compare' },
  { key: 'security', labelKey: 'nav.security' },
  { key: 'docs', labelKey: 'nav.docs' },
  { key: 'download', labelKey: 'nav.download' },
  { key: 'blog', labelKey: 'nav.news' },
]

/** Additional routes surfaced in the compact/mobile menu and footer. */
export const SECONDARY_NAV_ROUTES: ReadonlyArray<{ key: PageRouteKey; labelKey: string }> = [
  { key: 'providers', labelKey: 'nav.providers' },
  { key: 'migrate', labelKey: 'nav.migrate' },
  { key: 'benchmarks', labelKey: 'nav.benchmarks' },
  { key: 'about', labelKey: 'nav.about' },
]

/** Normalize a pathname to a leading and trailing slash form (`/docs/`). */
export function normalizePath(path: string): string {
  const pathname = (path.split(/[?#]/)[0] || '/').trim()
  const withLeading = pathname.startsWith('/') ? pathname : `/${pathname}`
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`
}

/**
 * True when `routePath` is the route itself or lives beneath it (so
 * `/solutions/personal/` highlights the Solutions nav item).
 */
export function isActiveRoute(routePath: string, route: string): boolean {
  const current = normalizePath(routePath)
  const target = normalizePath(route)
  if (target === '/') return current === '/'
  return current === target || current.startsWith(target)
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
