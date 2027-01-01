import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const news = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/news' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    author: z.string().default('Limnium'),
    date: z.coerce.date().optional(),
    /** ISO 8601 publication timestamp with timezone offset, e.g. `2026-12-16T21:57:28+08:00`. */
    publishedAt: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/, 'expected ISO 8601 date-time with timezone')
      .optional(),
    /** ISO 8601 last-edited timestamp with timezone offset. */
    updatedAt: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/, 'expected ISO 8601 date-time with timezone')
      .optional(),
    subjects: z.array(z.string()).optional(),
    draft: z.boolean().default(false),
  }),
})

export const collections = { news }
