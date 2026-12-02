import { Button, Group, Stack, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { Language } from '../../../shared/i18n/language'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import type { LanguageSectionProps } from '../model'

const LANGUAGE_OPTIONS: readonly Language[] = [Language.PL, Language.EN]

const OPTION_LABEL = {
  [Language.PL]: 'profile.language.polish',
  [Language.EN]: 'profile.language.english',
} as const

interface ResetLanguageButtonProps {
  readonly disabled?: boolean | undefined
  readonly onReset: () => void
}

function ResetLanguageButton({ disabled, onReset }: ResetLanguageButtonProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Button
      variant="subtle"
      disabled={disabled === true}
      onClick={onReset}
      style={{ minHeight: TOUCH_TARGET_REM }}
    >
      {t('profile.language.reset')}
    </Button>
  )
}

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
            disabled={props.disabled === true}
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
          <ResetLanguageButton disabled={props.disabled} onReset={props.onReset} />
        ) : null}
      </Group>
    </Stack>
  )
}
