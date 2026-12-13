import { describe, expect, it } from 'vitest'
import { ErrorCode } from '../shared/api/generated/enums'
import { commonResources } from '../shared/i18n/resources'

interface Bundle {
  readonly name: string
  readonly resources: {
    readonly pl: unknown
    readonly en: unknown
  }
}

interface FeatureI18nModule {
  readonly resources: Bundle['resources']
}

const featureModules = import.meta.glob<FeatureI18nModule>('../features/*/i18n.ts', {
  eager: true,
})

const bundles: readonly Bundle[] = [
  { name: 'common', resources: commonResources },
  ...Object.entries(featureModules).map(([path, module]) => ({
    name: path,
    resources: module.resources,
  })),
]

const ERROR_KEY = /(?:^|\.)error\.([a-z_]+)$/
const API_ERROR_CODES: ReadonlySet<string> = new Set(Object.values(ErrorCode))

// Screens show most failures as their own sentence ("Could not save the list.")
// and the code only picks the reaction, so these codes share one generic text
// per language; the common bundle carries it for every code in this set.
const GENERIC_API_ERRORS: ReadonlySet<string> = new Set([
  ErrorCode.BAD_REQUEST,
  ErrorCode.FILE_NAME_INVALID,
  ErrorCode.FILE_TOO_LARGE,
  ErrorCode.FILE_TYPE_NOT_ALLOWED,
  ErrorCode.FORBIDDEN,
  ErrorCode.INTERNAL_ERROR,
  ErrorCode.INVALID_BODY,
  ErrorCode.INVALID_CREDENTIALS,
  ErrorCode.INVALID_SORT,
  ErrorCode.METHOD_NOT_ALLOWED,
  ErrorCode.NOT_ACCEPTABLE,
  ErrorCode.NOT_FOUND,
  ErrorCode.PAYLOAD_TOO_LARGE,
  ErrorCode.TOO_MANY_REQUESTS,
  ErrorCode.UNAUTHENTICATED,
  ErrorCode.UNKNOWN_FIELD,
  ErrorCode.UNSUPPORTED_MEDIA_TYPE,
  ErrorCode.VALID_TIME_ZONE,
  ErrorCode.VALIDATION_FAILED,
])

function flatten(value: unknown, prefix = ''): Map<string, string> {
  const keys = new Map<string, string>()
  if (typeof value !== 'object' || value === null) {
    keys.set(prefix, String(value))
    return keys
  }
  for (const [name, child] of Object.entries(value as Record<string, unknown>)) {
    const path = prefix === '' ? name : `${prefix}.${name}`
    for (const [key, leaf] of flatten(child, path)) {
      keys.set(key, leaf)
    }
  }
  return keys
}

function errorKeys(translations: Map<string, string>): [string, string][] {
  const keys: [string, string][] = []
  for (const key of translations.keys()) {
    const code = ERROR_KEY.exec(key)?.[1]
    if (code !== undefined && API_ERROR_CODES.has(code)) {
      keys.push([key, code])
    }
  }
  return keys
}

describe('translation resources', () => {
  it('every Polish key has an English counterpart and the other way round', () => {
    for (const bundle of bundles) {
      const pl = flatten(bundle.resources.pl)
      const en = flatten(bundle.resources.en)
      expect({ bundle: bundle.name, keys: [...pl.keys()].sort() }).toEqual({
        bundle: bundle.name,
        keys: [...en.keys()].sort(),
      })
    }
  })

  it('no translation value is empty', () => {
    for (const bundle of bundles) {
      const values = [...flatten(bundle.resources.pl), ...flatten(bundle.resources.en)]
      const empty = values.filter(([, value]) => value.trim() === '')
      expect({ bundle: bundle.name, empty }).toEqual({ bundle: bundle.name, empty: [] })
    }
  })
})

describe('API error translations', () => {
  it('covers every generated code with a screen text or the generic message', () => {
    const shown = new Set<string>()
    for (const bundle of bundles) {
      const pl = flatten(bundle.resources.pl)
      const en = flatten(bundle.resources.en)
      for (const [key, code] of errorKeys(pl)) {
        expect(en.get(key), `${bundle.name} ${key}`).toBeDefined()
        shown.add(code)
      }
    }
    const unexplained = Object.values(ErrorCode).filter(
      (code) => !shown.has(code) && !GENERIC_API_ERRORS.has(code),
    )

    expect(unexplained).toEqual([])
  })

  it('translates every generic error code in both languages', () => {
    const pl = new Set(bundles.flatMap((bundle) => [...flatten(bundle.resources.pl).keys()]))
    const en = new Set(bundles.flatMap((bundle) => [...flatten(bundle.resources.en).keys()]))
    for (const code of GENERIC_API_ERRORS) {
      expect(pl.has(`error.${code}`), `pl error.${code}`).toBe(true)
      expect(en.has(`error.${code}`), `en error.${code}`).toBe(true)
    }
  })
})
