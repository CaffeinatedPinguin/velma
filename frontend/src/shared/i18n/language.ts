export const Language = {
  PL: 'pl',
  EN: 'en',
} as const

export type Language = (typeof Language)[keyof typeof Language]

export const DEFAULT_LANGUAGE = Language.PL

const ENGLISH_TAG = 'en'

// The browser language decides only between English and Polish: every other
// tag falls back to Polish, the application default (ADR 0008).
export function languageFromTag(tag: string | undefined): Language {
  if (tag === undefined) {
    return DEFAULT_LANGUAGE
  }

  return tag.toLowerCase().startsWith(ENGLISH_TAG) ? Language.EN : DEFAULT_LANGUAGE
}

export function detectLanguage(): Language {
  if (typeof navigator === 'undefined') {
    return DEFAULT_LANGUAGE
  }

  return languageFromTag(navigator.language)
}
