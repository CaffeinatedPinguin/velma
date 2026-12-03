import { Alert, Button, Stack, Text, Title } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { GetLanguageResponse, GetTimeZoneResponse } from '../../../shared/api/generated/types'
import { detectLanguage, languageFromTag } from '../../../shared/i18n/language'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import type { ProfileScreenModel } from '../useProfileScreen'
import { toI18nLanguage } from '../model'
import { LanguageSection } from './LanguageSection'
import { ThemeSection } from './ThemeSection'
import { TimeZoneSection } from './TimeZoneSection'

interface ProfileViewProps {
  readonly model: ProfileScreenModel
}

interface ProfileSettingsProps {
  readonly model: ProfileScreenModel
  readonly timeZone: GetTimeZoneResponse
  readonly language: GetLanguageResponse
}

function ProfileSettings({ model, timeZone, language }: ProfileSettingsProps): ReactElement {
  const { i18n } = useTranslation()
  const stored = language.language
  const confirmedZone = timeZone.zone ?? timeZone.effectiveZone

  return (
    <Stack gap="lg">
      <TimeZoneSection
        key={`${confirmedZone}:${String(model.zoneRestoreKey)}`}
        value={confirmedZone}
        effectiveZone={timeZone.effectiveZone}
        hasOwnZone={Boolean(timeZone.zone)}
        error={model.zoneError}
        onSave={model.selectZone}
        onReset={model.resetZone}
      />
      <LanguageSection
        selected={stored ? toI18nLanguage(stored) : languageFromTag(i18n.resolvedLanguage)}
        defaultLanguage={detectLanguage()}
        hasOwnChoice={Boolean(stored)}
        disabled={model.languageDisabled}
        onSelect={model.selectLanguage}
        onReset={model.resetLanguage}
      />
      <ThemeSection />
    </Stack>
  )
}

export function ProfileView({ model }: ProfileViewProps): ReactElement {
  const { t } = useTranslation()
  const loading = model.timeZone.isPending || model.language.isPending
  const failed = model.timeZone.isError || model.language.isError
  const { data: timeZone } = model.timeZone
  const { data: language } = model.language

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
      {timeZone !== undefined && language !== undefined ? (
        <ProfileSettings model={model} timeZone={timeZone} language={language} />
      ) : null}
    </Stack>
  )
}
