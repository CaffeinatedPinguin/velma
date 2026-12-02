import type { UseQueryResult } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiFieldErrors } from '../../shared/api'
import type { GetLanguageResponse, GetTimeZoneResponse } from '../../shared/api/generated/types'
import { detectLanguage } from '../../shared/i18n/language'
import type { Language } from '../../shared/i18n/language'
import {
  useLanguage,
  useResetLanguage,
  useResetTimeZone,
  useSetLanguage,
  useSetTimeZone,
  useTimeZone,
} from './api/profile.queries'
import { toProfileLanguage } from './model'

export interface ProfileScreenModel {
  readonly timeZone: UseQueryResult<GetTimeZoneResponse>
  readonly language: UseQueryResult<GetLanguageResponse>
  readonly zoneError: string | undefined
  readonly saveError: boolean
  readonly zoneRestoreKey: number
  readonly languageDisabled: boolean
  readonly retry: () => void
  readonly selectZone: (zone: string) => void
  readonly resetZone: () => void
  readonly selectLanguage: (language: Language) => void
  readonly resetLanguage: () => void
}

function hasFieldError(error: unknown, field: string): boolean {
  if (error === null || error === undefined) {
    return false
  }
  return field in apiFieldErrors(error)
}

// The zone settings: a rejected zone stays in its field so the person can correct
// it; any other failed zone save sends the time zone section back to the value the
// server confirmed (the restore key remounts only that section).
function useZoneSettings() {
  const { t } = useTranslation()
  const timeZone = useTimeZone()
  const setTimeZone = useSetTimeZone()
  const resetTimeZone = useResetTimeZone()
  const [zoneRestoreKey, setZoneRestoreKey] = useState(0)
  const zoneRejected = hasFieldError(setTimeZone.error, 'zone')

  return {
    timeZone,
    zoneError: zoneRejected ? t('profile.timeZone.unknown') : undefined,
    zoneSaveFailed: (setTimeZone.isError && !zoneRejected) || resetTimeZone.isError,
    zoneRestoreKey,
    selectZone: (zone: string) => {
      setTimeZone.mutate(
        { zone },
        {
          onError: (error) => {
            if (!hasFieldError(error, 'zone')) {
              setZoneRestoreKey((key) => key + 1)
            }
          },
        },
      )
    },
    resetZone: () => {
      resetTimeZone.mutate()
    },
  }
}

// The language settings: a saved choice changes the interface at once, and the
// reset returns the interface to the browser language.
function useLanguageSettings() {
  const { i18n } = useTranslation()
  const language = useLanguage()
  const setLanguage = useSetLanguage()
  const resetLanguage = useResetLanguage()

  return {
    language,
    languageFailed: setLanguage.isError || resetLanguage.isError,
    languageDisabled: setLanguage.isPending || resetLanguage.isPending,
    selectLanguage: (next: Language) => {
      setLanguage.mutate(
        { language: toProfileLanguage(next) },
        {
          onSuccess: () => {
            void i18n.changeLanguage(next)
          },
        },
      )
    },
    resetLanguage: () => {
      resetLanguage.mutate(undefined, {
        onSuccess: () => {
          void i18n.changeLanguage(detectLanguage())
        },
      })
    },
  }
}

export function useProfileScreen(): ProfileScreenModel {
  const zone = useZoneSettings()
  const language = useLanguageSettings()

  return {
    timeZone: zone.timeZone,
    language: language.language,
    zoneError: zone.zoneError,
    saveError: zone.zoneSaveFailed || language.languageFailed,
    zoneRestoreKey: zone.zoneRestoreKey,
    languageDisabled: language.languageDisabled,
    retry: () => {
      void zone.timeZone.refetch()
      void language.language.refetch()
    },
    selectZone: zone.selectZone,
    resetZone: zone.resetZone,
    selectLanguage: language.selectLanguage,
    resetLanguage: language.resetLanguage,
  }
}
