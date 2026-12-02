import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { toI18nLanguage } from './model'
import type { ProfileLanguageCode } from './model'

// The effective language of the signed-in person, as `me` reports it, drives the
// interface. The server picks it at the first login, so no request of its own is
// needed; the layout passes nothing while nobody is signed in.
export function useProfileLanguage(language: ProfileLanguageCode | undefined): void {
  const { i18n } = useTranslation()
  useEffect(() => {
    if (language !== undefined) {
      void i18n.changeLanguage(toI18nLanguage(language))
    }
  }, [i18n, language])
}
