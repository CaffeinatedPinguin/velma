import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import type { GetLanguageResponse, SetLanguageRequest } from '../../shared/api/generated/types'
import { detectLanguage } from '../../shared/i18n/language'
import { useLanguage, useSetLanguage } from './api/profile.queries'
import { toI18nLanguage, toProfileLanguage } from './model'
import type { ProfileLanguageCode } from './model'

type I18nInstance = ReturnType<typeof useTranslation>['i18n']

interface ApplyLanguageArgs {
  readonly stored: ProfileLanguageCode | null | undefined
  readonly i18n: I18nInstance
  readonly attempted: RefObject<boolean>
  readonly save: (request: SetLanguageRequest) => void
}

function applyProfileLanguage({ stored, i18n, attempted, save }: ApplyLanguageArgs): void {
  if (attempted.current) {
    return
  }
  attempted.current = true
  if (stored !== undefined && stored !== null) {
    const target = toI18nLanguage(stored)
    if (i18n.resolvedLanguage !== target) {
      void i18n.changeLanguage(target)
    }
    return
  }
  const detected = detectLanguage()
  void i18n.changeLanguage(detected)
  save({ language: toProfileLanguage(detected) })
}

// Runs once for a signed-in person: a stored language wins, otherwise the
// browser language is detected and saved. A failed save leaves the interface in
// the detected language and is not retried until the next sign-in.
export function useProfileLanguage(enabled: boolean): void {
  const { i18n } = useTranslation()
  const language = useLanguage(enabled)
  const { mutate: saveLanguage } = useSetLanguage()
  const attempted = useRef(false)

  useEffect(() => {
    if (!enabled) {
      // Signing out keeps this layout mounted; the next sign-in (possibly as a
      // different person) must bootstrap the language again.
      attempted.current = false
      return undefined
    }
    const data = language.data as GetLanguageResponse | null | undefined
    if (data === undefined || data === null) {
      return undefined
    }
    applyProfileLanguage({ stored: data.language, i18n, attempted, save: saveLanguage })
    return undefined
  }, [enabled, language.data, i18n, saveLanguage])
}
