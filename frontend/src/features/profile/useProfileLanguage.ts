import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { detectLanguage, Language } from '../../shared/i18n/language'
import { useLanguage, useStoreDetectedLanguage } from './api/profile.queries'
import { toI18nLanguage, toProfileLanguage } from './model'
import type { ProfileLanguageCode } from './model'

// The stored language, or the effective one `me` reports until the profile answer
// arrives, drives the interface. A browser that is neither Polish nor English
// still defaults to Polish even when its secondary Accept-Language entry made
// `me` report English.
function resolveInterfaceLanguage(
  effective: ProfileLanguageCode | undefined,
  stored: ProfileLanguageCode | null | undefined,
  detected: Language,
): Language | undefined {
  if (effective === undefined) {
    return undefined
  }

  if (stored !== null && stored !== undefined) {
    return toI18nLanguage(stored)
  }

  if (stored === null && detected === Language.PL) {
    return Language.PL
  }

  return toI18nLanguage(effective)
}

// On the first login of a session the stored language is still empty, so the
// frontend stores the detected browser language through the ordinary language
// API; a language stored earlier, and a reset later in the session, stay untouched.
export function useProfileLanguage(language: ProfileLanguageCode | undefined): void {
  const { i18n } = useTranslation()
  const stored = useLanguage(language !== undefined)
  const { mutate: saveLanguage } = useStoreDetectedLanguage()
  const checked = useRef(false)
  const detected = detectLanguage()
  const storedLanguage = stored.data?.language
  const interfaceLanguage = resolveInterfaceLanguage(language, storedLanguage, detected)

  useEffect(() => {
    if (interfaceLanguage !== undefined) {
      void i18n.changeLanguage(interfaceLanguage)
    }
  }, [i18n, interfaceLanguage])

  useEffect(() => {
    if (language === undefined) {
      checked.current = false

      return
    }

    if (checked.current || storedLanguage === undefined) {
      return
    }

    checked.current = true
    if (storedLanguage === null) {
      saveLanguage({ language: toProfileLanguage(detected) })
    }
  }, [detected, language, saveLanguage, storedLanguage])
}
