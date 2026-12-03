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

export interface RegionalPreferencesModel {
  readonly timeZone: UseQueryResult<GetTimeZoneResponse>
  readonly zoneError: string | undefined
  readonly saveFailed: boolean
  readonly zoneRestoreKey: number
  readonly retry: () => void
  readonly selectZone: (zone: string) => void
  readonly resetZone: () => void
}

export interface LanguagePreferencesModel {
  readonly language: UseQueryResult<GetLanguageResponse>
  readonly saveFailed: boolean
  readonly disabled: boolean
  readonly retry: () => void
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
// it; any other failed zone save sends the section back to the value the server
// confirmed (the restore key remounts only that section).
export function useRegionalPreferences(): RegionalPreferencesModel {
  const { t } = useTranslation()
  const timeZone = useTimeZone()
  const setTimeZone = useSetTimeZone()
  const resetTimeZone = useResetTimeZone()
  const [zoneRestoreKey, setZoneRestoreKey] = useState(0)
  const zoneRejected = hasFieldError(setTimeZone.error, 'zone')

  return {
    timeZone,
    zoneError: zoneRejected ? t('profile.timeZone.unknown') : undefined,
    saveFailed: (setTimeZone.isError && !zoneRejected) || resetTimeZone.isError,
    zoneRestoreKey,
    retry: () => {
      void timeZone.refetch()
    },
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
export function useLanguagePreferences(): LanguagePreferencesModel {
  const { i18n } = useTranslation()
  const language = useLanguage()
  const setLanguage = useSetLanguage()
  const resetLanguage = useResetLanguage()

  return {
    language,
    saveFailed: setLanguage.isError || resetLanguage.isError,
    disabled: setLanguage.isPending || resetLanguage.isPending,
    retry: () => {
      void language.refetch()
    },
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
