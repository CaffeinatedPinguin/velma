import { Alert, Button, Stack, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { detectLanguage, languageFromTag } from '../../../shared/i18n/language'
import { SectionCard, TOUCH_TARGET_REM } from '../../../shared/ui'
import { toI18nLanguage } from '../model'
import { useLanguagePreferences } from '../usePreferences'
import type { LanguagePreferencesModel } from '../usePreferences'
import { LanguageSection } from './LanguageSection'
import { ThemeSection } from './ThemeSection'

function LanguageContent({ model }: { readonly model: LanguagePreferencesModel }): ReactElement {
  const { t, i18n } = useTranslation()
  const language = model.language.data

  if (model.language.isError) {
    return (
      <Alert color="red" title={t('profile.loadError')}>
        <Button variant="default" onClick={model.retry} style={{ minHeight: TOUCH_TARGET_REM }}>
          {t('common.tryAgain')}
        </Button>
      </Alert>
    )
  }
  if (language === undefined) {
    return <Text c="dimmed">{t('profile.loading')}</Text>
  }

  const stored = language.language
  return (
    <Stack gap="lg">
      {model.saveFailed ? <Alert color="red">{t('profile.saveError')}</Alert> : null}
      <LanguageSection
        selected={stored ? toI18nLanguage(stored) : languageFromTag(i18n.resolvedLanguage)}
        defaultLanguage={detectLanguage()}
        hasOwnChoice={Boolean(stored)}
        disabled={model.disabled}
        onSelect={model.selectLanguage}
        onReset={model.resetLanguage}
      />
      <ThemeSection />
    </Stack>
  )
}

export function LanguageThemeCard(): ReactElement {
  const { t } = useTranslation()
  const model = useLanguagePreferences()
  return (
    <SectionCard heading={t('profile.languageThemeHeading')}>
      <LanguageContent model={model} />
    </SectionCard>
  )
}
