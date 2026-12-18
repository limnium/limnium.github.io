#!/usr/bin/env node
// i18n-status.mjs — per-locale translation catalog coverage report.
//
// Compares every catalog in src/i18n/locales/*.json against the English
// catalog (the reference key set and placeholder contract). With --strict it
// exits non-zero when a locale file is missing/extra, when a key is missing or
// extra, when a value is empty, or when `{placeholder}` names differ.
//
// Usage:
//   node scripts/i18n-status.mjs [--strict] [--json]

import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const scriptDir = dirname(fileURLToPath(import.meta.url))
const root = join(scriptDir, '..')
const configPath = join(root, 'src/i18n/config.ts')
const localesDir = join(root, 'src/i18n/locales')
const REFERENCE = 'en'
const PLACEHOLDER = /\{([a-zA-Z0-9_]+)\}/g

let opts
try {
  opts = parseArgs({
    options: {
      strict: { type: 'boolean', default: false },
      json: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  }).values
} catch (err) {
  console.error(`i18n-status: ${err.message}`)
  process.exit(2)
}

if (opts.help) {
  console.log(`Usage: node scripts/i18n-status.mjs [--strict] [--json]

Reports per-locale translation catalog coverage against src/i18n/locales/en.json.

Options:
  --strict   Exit 1 on missing/extra locale files, missing/extra keys,
             empty values, or mismatched {placeholder} names.
  --json     Emit a machine-readable report.
  -h, --help Show this help.`)
  process.exit(0)
}

function loadExpectedLocales() {
  if (!existsSync(configPath)) {
    console.error(`i18n-status: missing ${configPath}`)
    process.exit(2)
  }
  const source = readFileSync(configPath, 'utf8')
  const match = source.match(/export const LOCALES\s*=\s*\[([\s\S]*?)\]\s*as const/)
  if (!match) {
    console.error('i18n-status: could not read LOCALES from src/i18n/config.ts')
    process.exit(2)
  }
  return [...match[1].matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1])
}

function placeholders(value) {
  if (typeof value !== 'string') return []
  return [...value.matchAll(PLACEHOLDER)].map((m) => m[1]).sort()
}

const expectedLocales = loadExpectedLocales()
const errors = []
const reports = []

let referenceCatalog = null
if (!existsSync(join(localesDir, `${REFERENCE}.json`))) {
  errors.push(`Missing reference catalog: src/i18n/locales/${REFERENCE}.json`)
} else {
  try {
    referenceCatalog = JSON.parse(
      readFileSync(join(localesDir, `${REFERENCE}.json`), 'utf8'),
    )
  } catch (err) {
    errors.push(`Invalid JSON in src/i18n/locales/${REFERENCE}.json: ${err.message}`)
  }
}

if (!referenceCatalog) {
  console.error(`i18n-status: cannot read reference catalog (${REFERENCE})`)
  for (const error of errors) console.error(`  - ${error}`)
  process.exit(2)
}

const referenceKeys = Object.keys(referenceCatalog)
const catalogFiles = existsSync(localesDir)
  ? readdirSync(localesDir).filter((name) => name.endsWith('.json'))
  : []
const expectedFiles = expectedLocales.map((locale) => `${locale}.json`)

for (const locale of expectedLocales) {
  const file = `${locale}.json`
  const path = join(localesDir, file)
  if (!existsSync(path)) {
    errors.push(`Missing catalog file for locale "${locale}": src/i18n/locales/${file}`)
    reports.push({
      locale,
      missingFile: true,
      keys: 0,
      present: 0,
      missing: referenceKeys.length,
      extra: 0,
      empty: 0,
      placeholderMismatches: 0,
      missingKeys: referenceKeys,
      extraKeys: [],
      placeholderDetails: [],
    })
    continue
  }

  let catalog
  try {
    catalog = JSON.parse(readFileSync(path, 'utf8'))
  } catch (err) {
    errors.push(`Invalid JSON in src/i18n/locales/${file}: ${err.message}`)
    reports.push({
      locale,
      invalidJson: true,
      keys: 0,
      present: 0,
      missing: referenceKeys.length,
      extra: 0,
      empty: 0,
      placeholderMismatches: 0,
      missingKeys: referenceKeys,
      extraKeys: [],
      placeholderDetails: [],
    })
    continue
  }

  const keys = Object.keys(catalog)
  const keySet = new Set(keys)
  const missingKeys = referenceKeys.filter((key) => !keySet.has(key))
  const extraKeys = keys.filter((key) => !(key in referenceCatalog))
  const emptyKeys = []
  const placeholderDetails = []

  for (const key of referenceKeys) {
    if (!keySet.has(key)) continue
    const value = catalog[key]
    if (typeof value !== 'string' || value.trim().length === 0) {
      emptyKeys.push(key)
      continue
    }
    const expectedPh = placeholders(referenceCatalog[key])
    const actualPh = placeholders(value)
    if (expectedPh.join(',') !== actualPh.join(',')) {
      placeholderDetails.push({
        key,
        expected: expectedPh,
        actual: actualPh,
      })
    }
  }

  const present = referenceKeys.filter((key) => {
    if (!keySet.has(key)) return false
    const value = catalog[key]
    return typeof value === 'string' && value.trim().length > 0
  }).length

  if (missingKeys.length > 0) {
    errors.push(`Locale "${locale}" is missing ${missingKeys.length} key(s): ${missingKeys.join(', ')}`)
  }
  if (extraKeys.length > 0) {
    errors.push(`Locale "${locale}" has ${extraKeys.length} extra key(s): ${extraKeys.join(', ')}`)
  }
  if (emptyKeys.length > 0) {
    errors.push(`Locale "${locale}" has ${emptyKeys.length} empty value(s): ${emptyKeys.join(', ')}`)
  }
  if (placeholderDetails.length > 0) {
    errors.push(
      `Locale "${locale}" has ${placeholderDetails.length} placeholder mismatch(es): ${placeholderDetails
        .map((item) => item.key)
        .join(', ')}`,
    )
  }

  reports.push({
    locale,
    keys: keys.length,
    present,
    missing: missingKeys.length,
    extra: extraKeys.length,
    empty: emptyKeys.length,
    placeholderMismatches: placeholderDetails.length,
    missingKeys,
    extraKeys,
    placeholderDetails,
  })
}

const extraCatalogFiles = catalogFiles.filter((name) => !expectedFiles.includes(name))
for (const file of extraCatalogFiles) {
  errors.push(`Extra catalog file not listed in LOCALES: src/i18n/locales/${file}`)
}
const missingCatalogFiles = expectedFiles.filter((name) => !catalogFiles.includes(name))

const totalKeys = referenceKeys.length
const completeLocales = reports.filter(
  (r) =>
    !r.missingFile &&
    !r.invalidJson &&
    r.missing === 0 &&
    r.extra === 0 &&
    r.empty === 0 &&
    r.placeholderMismatches === 0,
).length

const summary = {
  locales: expectedLocales.length,
  referenceKeys: totalKeys,
  completeLocales,
  extraCatalogFiles,
  missingCatalogFiles,
  errors,
}

if (opts.json) {
  console.log(JSON.stringify({ summary, locales: reports }, null, 2))
} else {
  console.log('i18n translation catalog status\n')
  const pad = (value, width) => String(value).padEnd(width)
  console.log(
    `${pad('Locale', 10)} ${pad('Keys', 6)} ${pad('Present', 9)} ${pad('Missing', 9)} ${pad('Extra', 7)} ${pad('Empty', 7)} Placeholders`,
  )
  for (const report of reports) {
    const status = report.missingFile
      ? 'MISSING FILE'
      : report.invalidJson
        ? 'INVALID JSON'
        : report.placeholderMismatches > 0
          ? 'MISMATCH'
          : 'ok'
    console.log(
      `${pad(report.locale, 10)} ${pad(report.keys, 6)} ${pad(report.present, 9)} ${pad(report.missing, 9)} ${pad(report.extra, 7)} ${pad(report.empty, 7)} ${status}`,
    )
  }
  console.log(
    `\nReference key set: ${totalKeys} keys (src/i18n/locales/${REFERENCE}.json)`,
  )
  console.log(
    `Complete catalogs: ${completeLocales}/${expectedLocales.length}` +
      ` (${reports.length - completeLocales} with gaps)`,
  )
  if (errors.length > 0) {
    console.log('\nIssues:')
    for (const error of errors) console.log(`  - ${error}`)
  } else {
    console.log('\nAll catalogs are complete and placeholders match.')
  }
}

if (opts.strict && errors.length > 0) {
  if (!opts.json) console.log('\ni18n status FAILED (--strict)')
  process.exit(1)
}
if (!opts.json) console.log('\ni18n status OK')
