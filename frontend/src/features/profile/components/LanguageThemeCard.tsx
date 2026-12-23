import { Alert } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { detectLanguage, languageFromTag } from '../../../shared/i18n/language'
import { SectionBlock, SectionCard } from '../../../shared/ui'
import { toI18nLanguage } from '../model'
import { useLanguagePreferences } from '../usePreferences'
import type { LanguagePreferencesModel } from '../usePreferences'
import { LanguageSection } from './LanguageSection'
import { PreferencesUnready } from './PreferencesUnready'
import { ThemeSection } from './ThemeSection'

function LanguageContent({ model }: { readonly model: LanguagePreferencesModel }): ReactElement {
  const { t, i18n } = useTranslation()
  const language = model.language.data

  if (model.language.isError || language === undefined) {
    return <PreferencesUnready failed={model.language.isError} onRetry={model.retry} />
  }

  const stored = language.language

  return (
    <>
      {model.saveFailed ? (
        <SectionBlock>
          <Alert color="red">{t('profile.saveError')}</Alert>
        </SectionBlock>
      ) : null}
      <LanguageSection
        selected={stored ? toI18nLanguage(stored) : languageFromTag(i18n.resolvedLanguage)}
        defaultLanguage={detectLanguage()}
        hasOwnChoice={Boolean(stored)}
        disabled={model.disabled}
        onSelect={model.selectLanguage}
        onReset={model.resetLanguage}
      />
      <ThemeSection />
    </>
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
