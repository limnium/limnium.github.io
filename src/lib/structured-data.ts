import type { CollectionEntry } from 'astro:content'
import { SITE } from '~/data/site'
import { t } from '~/i18n'
import { LOCALE_META, type Locale } from '~/i18n/config'
import { localePath } from '~/i18n/routes'

/** A single JSON-LD node ready to be serialized into a `<script>` block. */
export type JsonLdBlock = Record<string, unknown>

export type NewsPost = CollectionEntry<'news'>

const SITE_ORIGIN = SITE.url.replace(/\/$/, '')

const ORGANIZATION: JsonLdBlock = {
  '@type': 'Organization',
  name: SITE.name,
  url: `${SITE_ORIGIN}/`,
  sameAs: [SITE.github],
}

const PUBLISHER: JsonLdBlock = {
  ...ORGANIZATION,
  logo: {
    '@type': 'ImageObject',
    url: `${SITE_ORIGIN}/logo.png`,
    width: 512,
    height: 512,
  },
}

/** The canonical URL of a published news post in a given locale. */
export function newsPostUrl(post: NewsPost, locale: Locale): string {
  return `${SITE_ORIGIN}${localePath(locale, `/blog/${post.id}/`)}`
}

/** The blog index URL in a given locale. */
export function blogUrl(locale: Locale): string {
  return `${SITE_ORIGIN}${localePath(locale, '/blog/')}`
}

function authorFor(name: string): JsonLdBlock {
  if (name === SITE.name || name === 'Limnium') return ORGANIZATION
  return { '@type': 'Person', name }
}

function publishedDate(post: NewsPost): string {
  if (post.data.publishedAt) return post.data.publishedAt
  const isoDate = post.data.date
    ? post.data.date.toISOString().slice(0, 10)
    : post.id.slice(0, 10)
  return `${isoDate}T00:00:00Z`
}

/**
 * `NewsArticle` structured data for a news post: headline, description, author,
 * publisher, image, `datePublished` with time and timezone, and the page it
 * describes as `mainEntityOfPage`.
 */
export function newsArticleJsonLd(
  post: NewsPost,
  locale: Locale,
  canonicalUrl: string = newsPostUrl(post, locale),
): JsonLdBlock {
  const { data } = post
  const article: JsonLdBlock = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    '@id': `${canonicalUrl}#article`,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    url: canonicalUrl,
    headline: data.title,
    datePublished: publishedDate(post),
    inLanguage: LOCALE_META[locale].htmlLang,
    author: authorFor(data.author),
    publisher: PUBLISHER,
    image: {
      '@type': 'ImageObject',
      url: `${SITE_ORIGIN}/og.png`,
      width: 1200,
      height: 630,
      caption: data.title,
    },
    isPartOf: {
      '@type': 'Blog',
      '@id': `${blogUrl(locale)}#blog`,
      name: t(locale, 'blog.heading'),
      url: blogUrl(locale),
    },
  }
  if (data.description) article.description = data.description
  if (data.updatedAt) article.dateModified = data.updatedAt
  if (data.subjects && data.subjects.length > 0) article.keywords = data.subjects
  return article
}

/** `Blog` structured data for a blog index page. */
export function blogJsonLd(locale: Locale): JsonLdBlock {
  const url = blogUrl(locale)
  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': `${url}#blog`,
    name: t(locale, 'blog.heading'),
    description: t(locale, 'meta.news.description'),
    url,
    inLanguage: LOCALE_META[locale].htmlLang,
    publisher: PUBLISHER,
  }
}

export interface BreadcrumbItem {
  name: string
  url: string
}

/** A `BreadcrumbList` in the order given (position starts at 1). */
export function breadcrumbJsonLd(
  items: ReadonlyArray<BreadcrumbItem>,
  idUrl?: string,
): JsonLdBlock {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    ...(idUrl ? { '@id': `${idUrl}#breadcrumb` } : {}),
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  }
}

/**
 * Serialize a JSON-LD block for embedding in HTML. `<`, `>`, and `&` are
 * escaped so a title containing `</script>` cannot close the element.
 */
export function serializeJsonLd(block: JsonLdBlock): string {
  return JSON.stringify(block)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}
