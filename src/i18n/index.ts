import { DEFAULT_LOCALE, LOCALES, type Locale } from './config'
import en from './locales/en.json'
import de from './locales/de.json'
import es from './locales/es.json'
import fr from './locales/fr.json'
import it from './locales/it.json'
import ja from './locales/ja.json'
import ko from './locales/ko.json'
import pt from './locales/pt.json'
import ru from './locales/ru.json'
import zhHans from './locales/zh-Hans.json'
import zhHant from './locales/zh-Hant.json'

export type Catalog = Record<string, string>

export const CATALOGS: Record<Locale, Catalog> = {
  en,
  de,
  es,
  fr,
  it,
  ja,
  ko,
  pt,
  ru,
  'zh-Hans': zhHans,
  'zh-Hant': zhHant,
}

const PLACEHOLDER = /\{([a-zA-Z0-9_]+)\}/g

export function getMessage(locale: Locale, key: string): string {
  const catalog = CATALOGS[locale] ?? CATALOGS[DEFAULT_LOCALE]
  const value = catalog[key]
  if (typeof value === 'string' && value.length > 0) return value
  const fallback = CATALOGS[DEFAULT_LOCALE][key]
  return typeof fallback === 'string' ? fallback : key
}

/**
 * Translate a catalog key for a locale, deterministically falling back to the
 * English catalog for missing or empty values. `{name}` placeholders are
 * interpolated from `vars`; unknown placeholders are left intact.
 */
export function t(
  locale: Locale,
  key: string,
  vars?: Record<string, string | number>,
): string {
  const message = getMessage(locale, key)
  if (!vars) return message
  return message.replace(PLACEHOLDER, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match,
  )
}

export interface AlternateLink {
  hreflang: string
  href: string
}

export interface LocaleOption {
  code: Locale
  label: string
  htmlLang: string
  href: string
  current: boolean
}

/** Hreflang alternates for a canonical route, including x-default. */
export function alternateLinks(
  site: URL | string,
  routePath: string,
  build: (locale: Locale, routePath: string) => string,
): AlternateLink[] {
  const base = new URL(String(site))
  const links: AlternateLink[] = LOCALES.map((locale) => ({
    hreflang: locale,
    href: new URL(build(locale, routePath), base).href,
  }))
  links.push({
    hreflang: 'x-default',
    href: new URL(build(DEFAULT_LOCALE, routePath), base).href,
  })
  return links
}
