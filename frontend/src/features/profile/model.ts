import type { GetLanguageResponse, GetTimeZoneResponse } from '../../shared/api/generated/types'
import { Language } from '../../shared/i18n/language'

export const TOUCH_TARGET_REM = '2.75rem'

// The contract spells the language in upper case, i18next in lower case; this
// module is the single place the two vocabularies meet.
export type ProfileLanguageCode = NonNullable<GetLanguageResponse['language']>

export type TimeZoneSource = GetTimeZoneResponse['source']

const I18N_LANGUAGE: Record<ProfileLanguageCode, Language> = {
  PL: Language.PL,
  EN: Language.EN,
}

const PROFILE_LANGUAGE: Record<Language, ProfileLanguageCode> = {
  [Language.PL]: 'PL',
  [Language.EN]: 'EN',
}

export function toI18nLanguage(language: ProfileLanguageCode): Language {
  return I18N_LANGUAGE[language]
}

export function toProfileLanguage(language: Language): ProfileLanguageCode {
  return PROFILE_LANGUAGE[language]
}

export interface TimeZoneSectionProps {
  readonly value: string
  readonly effectiveZone: string
  readonly source: TimeZoneSource
  readonly error?: string | undefined
  readonly onSave: (zone: string) => void
  readonly onReset: () => void
}

export interface LanguageSectionProps {
  readonly selected: Language
  readonly defaultLanguage: Language
  readonly hasOwnChoice: boolean
  readonly disabled?: boolean | undefined
  readonly onSelect: (language: Language) => void
  readonly onReset: () => void
}
