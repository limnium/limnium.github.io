export const LOCALES = [
  'en',
  'de',
  'es',
  'fr',
  'it',
  'ja',
  'ko',
  'pt',
  'ru',
  'zh-Hans',
  'zh-Hant',
] as const

export type Locale = (typeof LOCALES)[number]

export const DEFAULT_LOCALE: Locale = 'en'

export const NON_DEFAULT_LOCALES = LOCALES.filter(
  (locale): locale is Exclude<Locale, 'en'> => locale !== DEFAULT_LOCALE,
)

export interface LocaleMeta {
  /** Native name shown in the language switcher. */
  label: string
  /** Value for the `lang` attribute on `<html>` and hreflang attributes. */
  htmlLang: string
  /** Open Graph locale code (language_TERRITORY). */
  ogLocale: string
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  en: { label: 'English', htmlLang: 'en', ogLocale: 'en_US' },
  de: { label: 'Deutsch', htmlLang: 'de', ogLocale: 'de_DE' },
  es: { label: 'Español', htmlLang: 'es', ogLocale: 'es_ES' },
  fr: { label: 'Français', htmlLang: 'fr', ogLocale: 'fr_FR' },
  it: { label: 'Italiano', htmlLang: 'it', ogLocale: 'it_IT' },
  ja: { label: '日本語', htmlLang: 'ja', ogLocale: 'ja_JP' },
  ko: { label: '한국어', htmlLang: 'ko', ogLocale: 'ko_KR' },
  pt: { label: 'Português', htmlLang: 'pt', ogLocale: 'pt_BR' },
  ru: { label: 'Русский', htmlLang: 'ru', ogLocale: 'ru_RU' },
  'zh-Hans': { label: '简体中文', htmlLang: 'zh-Hans', ogLocale: 'zh_CN' },
  'zh-Hant': { label: '繁體中文', htmlLang: 'zh-Hant', ogLocale: 'zh_TW' },
}

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value)
}

export function parseLocale(value: string | undefined): Locale {
  return value && isLocale(value) ? value : DEFAULT_LOCALE
}

/** Shared getStaticPaths result for unprefixed-default locale routes. */
export function localeStaticPaths() {
  return NON_DEFAULT_LOCALES.map((locale) => ({
    params: { locale },
  }))
}
