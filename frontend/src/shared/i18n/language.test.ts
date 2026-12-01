import { describe, expect, it } from 'vitest'
import { DEFAULT_LANGUAGE, Language, languageFromTag } from './language'

describe('languageFromTag', () => {
  it('uses English only for an en tag', () => {
    expect(languageFromTag('en')).toBe(Language.EN)
    expect(languageFromTag('en-US')).toBe(Language.EN)
    expect(languageFromTag('EN-gb')).toBe(Language.EN)
  })

  it('falls back to Polish for every other tag', () => {
    expect(languageFromTag('pl-PL')).toBe(Language.PL)
    expect(languageFromTag('de-DE')).toBe(DEFAULT_LANGUAGE)
    expect(languageFromTag(undefined)).toBe(DEFAULT_LANGUAGE)
  })
})
