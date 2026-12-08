import { createI18n } from '../shared/i18n'
import type { I18nResources } from '../shared/i18n'
import { resources as shellResources } from './shell/i18n'

interface FeatureI18nModule {
  readonly resources: I18nResources
}

// A feature added later registers its own translations without editing this
// file; the bundles meet in this single place (ADR 0008).
const featureModules = import.meta.glob<FeatureI18nModule>('../features/*/i18n.ts', {
  eager: true,
})

const featureResources = Object.values(featureModules).map((module) => module.resources)

const i18n = createI18n([...featureResources, shellResources])

export default i18n
