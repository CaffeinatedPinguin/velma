import { Button, Group, Stack, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { Language } from '../../../shared/i18n/language'
import { TOUCH_TARGET_REM } from '../model'
import type { LanguageSectionProps } from '../model'

const LANGUAGE_OPTIONS: readonly Language[] = [Language.PL, Language.EN]

const OPTION_LABEL = {
  [Language.PL]: 'profile.language.polish',
  [Language.EN]: 'profile.language.english',
} as const

export function LanguageSection(props: LanguageSectionProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Stack gap="sm">
      <Text fw={500}>{t('profile.language.heading')}</Text>
      <Group gap="sm" role="radiogroup" aria-label={t('profile.language.label')}>
        {LANGUAGE_OPTIONS.map((language) => (
          <Button
            key={language}
            role="radio"
            aria-checked={language === props.selected}
            variant={language === props.selected ? 'filled' : 'default'}
            onClick={() => {
              props.onSelect(language)
            }}
            style={{ minHeight: TOUCH_TARGET_REM }}
          >
            {t(OPTION_LABEL[language])}
          </Button>
        ))}
      </Group>
      <Group gap="sm" wrap="wrap">
        <Text size="sm" c="dimmed">
          {t('profile.language.default', {
            language: t(OPTION_LABEL[props.defaultLanguage]),
          })}
        </Text>
        {props.hasOwnChoice ? (
          <Button variant="subtle" onClick={props.onReset} style={{ minHeight: TOUCH_TARGET_REM }}>
            {t('profile.language.reset')}
          </Button>
        ) : null}
      </Group>
    </Stack>
  )
}
