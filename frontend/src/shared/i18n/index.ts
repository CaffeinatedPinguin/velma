import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { detectLanguage, Language } from './language'
import { commonResources } from './resources'

export { DEFAULT_LANGUAGE, detectLanguage, Language } from './language'

export type I18nResources = Record<Language, object>

const DEFAULT_NAMESPACE = 'translation'
const LANGUAGE_CHANGED_EVENT = 'languageChanged'

function applyDocumentLanguage(language: string): void {
  document.documentElement.lang = language
}

// The shared module owns the i18next instance and the app module passes in the
// per-feature bundles, so the shared layer never imports a feature.
export function createI18n(featureResources: readonly I18nResources[] = []): typeof i18n {
  void i18n.use(initReactI18next).init({
    resources: {
      [Language.PL]: { [DEFAULT_NAMESPACE]: { ...commonResources.pl } },
      [Language.EN]: { [DEFAULT_NAMESPACE]: { ...commonResources.en } },
    },
    lng: detectLanguage(),
    fallbackLng: Language.EN,
    interpolation: { escapeValue: false },
  })

  for (const bundle of featureResources) {
    for (const language of Object.values(Language)) {
      i18n.addResourceBundle(language, DEFAULT_NAMESPACE, bundle[language], true, true)
    }
  }

  i18n.on(LANGUAGE_CHANGED_EVENT, applyDocumentLanguage)
  applyDocumentLanguage(i18n.language)

  return i18n
}
