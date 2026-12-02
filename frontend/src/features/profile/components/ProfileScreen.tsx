import { Alert, Button, Stack, Text, Title } from '@mantine/core'
import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactElement } from 'react'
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
  readonly onSelectZone: (zone: string) => void
  readonly onResetZone: () => void
  readonly onSelectLanguage: (language: Language) => void
  readonly onResetLanguage: () => void
}

function ProfileContent(props: ProfileContentProps): ReactElement {
  const { i18n } = useTranslation()
  const stored = props.language.language
  const selected =
    stored === undefined ? languageFromTag(i18n.resolvedLanguage) : toI18nLanguage(stored)

  return (
    <Stack gap="lg">
      <TimeZoneSection
        key={props.timeZone.zone ?? props.timeZone.effectiveZone}
        value={props.timeZone.zone ?? props.timeZone.effectiveZone}
        effectiveZone={props.timeZone.effectiveZone}
        source={props.timeZone.source}
        error={props.zoneError}
        onSelect={props.onSelectZone}
        onReset={props.onResetZone}
      />
      <LanguageSection
        selected={selected}
        defaultLanguage={detectLanguage()}
        hasOwnChoice={stored !== undefined}
        onSelect={props.onSelectLanguage}
        onReset={props.onResetLanguage}
      />
    </Stack>
  )
}

interface ProfileScreenModel {
  readonly timeZone: UseQueryResult<GetTimeZoneResponse>
  readonly language: UseQueryResult<GetLanguageResponse>
  readonly zoneError: string | undefined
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
  const setTimeZone = useSetTimeZone()
  const resetTimeZone = useResetTimeZone()
  const setLanguage = useSetLanguage()
  const resetLanguage = useResetLanguage()

  return {
    timeZone,
    language,
    zoneError: fieldError(setTimeZone.error, 'zone', t('profile.timeZone.unknown')),
    retry: () => {
      void timeZone.refetch()
      void language.refetch()
    },
    selectZone: (zone) => {
      setTimeZone.mutate({ zone })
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
      {model.timeZone.data !== undefined && model.language.data !== undefined ? (
        <ProfileContent
          timeZone={model.timeZone.data}
          language={model.language.data}
          zoneError={model.zoneError}
          onSelectZone={model.selectZone}
          onResetZone={model.resetZone}
          onSelectLanguage={model.selectLanguage}
          onResetLanguage={model.resetLanguage}
        />
      ) : null}
    </Stack>
  )
}
