import { Alert, Button, Stack, Text, Title } from '@mantine/core'
import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiFieldErrors } from '../../../shared/api'
import type { GetLanguageResponse, GetTimeZoneResponse } from '../../../shared/api/generated/types'
import { detectLanguage, languageFromTag } from '../../../shared/i18n/language'
import type { Language } from '../../../shared/i18n/language'
import {
  useLanguage,
  useResetLanguage,
  useResetTimeZone,
  useSetLanguage,
  useSetTimeZone,
  useTimeZone,
} from '../api/profile.queries'
import { TOUCH_TARGET_REM, toI18nLanguage, toProfileLanguage } from '../model'
import { LanguageSection } from './LanguageSection'
import { TimeZoneSection } from './TimeZoneSection'

type I18nInstance = ReturnType<typeof useTranslation>['i18n']
type SaveLanguage = ReturnType<typeof useSetLanguage>['mutate']
type ResetLanguage = ReturnType<typeof useResetLanguage>['mutate']

function fieldError(error: unknown, field: string, message: string): string | undefined {
  if (error === null || error === undefined) {
    return undefined
  }
  return field in apiFieldErrors(error) ? message : undefined
}

function isZoneFieldError(error: unknown): boolean {
  if (error === null || error === undefined) {
    return false
  }
  return 'zone' in apiFieldErrors(error)
}

// A rejected zone stays in the field so the person can correct it; any other
// failed save goes back to the value the server confirmed.
function onZoneSaveError(restore: () => void): (error: unknown) => void {
  return (error) => {
    if (!isZoneFieldError(error)) {
      restore()
    }
  }
}

function saveLanguageChoice(save: SaveLanguage, i18n: I18nInstance, next: Language): void {
  save(
    { language: toProfileLanguage(next) },
    {
      onSuccess: () => {
        void i18n.changeLanguage(next)
      },
    },
  )
}

function saveBrowserLanguage(reset: ResetLanguage, i18n: I18nInstance): void {
  reset(undefined, {
    onSuccess: () => {
      void i18n.changeLanguage(detectLanguage())
    },
  })
}

interface ProfileContentProps {
  readonly timeZone: GetTimeZoneResponse
  readonly language: GetLanguageResponse
  readonly zoneError?: string | undefined
  readonly languageDisabled: boolean
  readonly onSelectZone: (zone: string) => void
  readonly onResetZone: () => void
  readonly onSelectLanguage: (language: Language) => void
  readonly onResetLanguage: () => void
}

function ProfileContent(props: ProfileContentProps): ReactElement {
  const { i18n } = useTranslation()
  const stored = props.language.language
  const selected =
    stored === undefined || stored === null
      ? languageFromTag(i18n.resolvedLanguage)
      : toI18nLanguage(stored)

  return (
    <Stack gap="lg">
      <TimeZoneSection
        key={props.timeZone.zone ?? props.timeZone.effectiveZone}
        value={props.timeZone.zone ?? props.timeZone.effectiveZone}
        effectiveZone={props.timeZone.effectiveZone}
        source={props.timeZone.source}
        error={props.zoneError}
        onSave={props.onSelectZone}
        onReset={props.onResetZone}
      />
      <LanguageSection
        selected={selected}
        defaultLanguage={detectLanguage()}
        hasOwnChoice={stored !== undefined && stored !== null}
        disabled={props.languageDisabled}
        onSelect={props.onSelectLanguage}
        onReset={props.onResetLanguage}
      />
    </Stack>
  )
}

interface ProfileMutations {
  readonly setTimeZone: ReturnType<typeof useSetTimeZone>
  readonly resetTimeZone: ReturnType<typeof useResetTimeZone>
  readonly setLanguage: ReturnType<typeof useSetLanguage>
  readonly resetLanguage: ReturnType<typeof useResetLanguage>
}

function useProfileMutations(): ProfileMutations {
  const setTimeZone = useSetTimeZone()
  const resetTimeZone = useResetTimeZone()
  const setLanguage = useSetLanguage()
  const resetLanguage = useResetLanguage()

  return { setTimeZone, resetTimeZone, setLanguage, resetLanguage }
}

function retryProfile(
  timeZone: UseQueryResult<GetTimeZoneResponse>,
  language: UseQueryResult<GetLanguageResponse>,
): () => void {
  return () => {
    void timeZone.refetch()
    void language.refetch()
  }
}

interface ProfileScreenModel {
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

function useProfileScreen(): ProfileScreenModel {
  const { t, i18n } = useTranslation()
  const timeZone = useTimeZone()
  const language = useLanguage()
  const { setTimeZone, resetTimeZone, setLanguage, resetLanguage } = useProfileMutations()
  const [zoneRestoreKey, setZoneRestoreKey] = useState(0)
  const zoneError = fieldError(setTimeZone.error, 'zone', t('profile.timeZone.unknown'))
  const saveError =
    (setTimeZone.isError && zoneError === undefined) ||
    resetTimeZone.isError ||
    setLanguage.isError ||
    resetLanguage.isError

  function restoreZone(): void {
    setZoneRestoreKey((key) => key + 1)
  }

  return {
    timeZone,
    language,
    zoneError,
    saveError,
    zoneRestoreKey,
    languageDisabled: setLanguage.isPending || resetLanguage.isPending,
    retry: retryProfile(timeZone, language),
    selectZone: (zone) => {
      setTimeZone.mutate({ zone }, { onError: onZoneSaveError(restoreZone) })
    },
    resetZone: () => {
      resetTimeZone.mutate()
    },
    selectLanguage: (next) => {
      saveLanguageChoice(setLanguage.mutate, i18n, next)
    },
    resetLanguage: () => {
      saveBrowserLanguage(resetLanguage.mutate, i18n)
    },
  }
}

export function ProfileScreen(): ReactElement {
  const { t } = useTranslation()
  const model = useProfileScreen()
  const loading = model.timeZone.isPending || model.language.isPending
  const failed = model.timeZone.isError || model.language.isError

  return (
    <Stack gap="md">
      <Title order={2}>{t('profile.heading')}</Title>
      {loading ? <Text c="dimmed">{t('profile.loading')}</Text> : null}
      {failed ? (
        <Alert color="red" title={t('profile.loadError')}>
          <Button variant="default" onClick={model.retry} style={{ minHeight: TOUCH_TARGET_REM }}>
            {t('common.tryAgain')}
          </Button>
        </Alert>
      ) : null}
      {model.saveError ? <Alert color="red">{t('profile.saveError')}</Alert> : null}
      {model.timeZone.data !== undefined && model.language.data !== undefined ? (
        <ProfileContent
          key={model.zoneRestoreKey}
          timeZone={model.timeZone.data}
          language={model.language.data}
          zoneError={model.zoneError}
          languageDisabled={model.languageDisabled}
          onSelectZone={model.selectZone}
          onResetZone={model.resetZone}
          onSelectLanguage={model.selectLanguage}
          onResetLanguage={model.resetLanguage}
        />
      ) : null}
    </Stack>
  )
}
