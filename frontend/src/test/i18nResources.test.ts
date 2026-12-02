import { describe, expect, it } from 'vitest'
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
