import { Group, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { Language } from '../../../shared/i18n/language'
import { ChoiceSegmentedControl, ResetButton, SettingRow } from '../../../shared/ui'
import type { LanguageSectionProps } from '../model'

const LANGUAGE_OPTIONS: readonly Language[] = [Language.PL, Language.EN]

const OPTION_LABEL: Record<Language, string> = {
  [Language.PL]: 'profile.language.polish',
  [Language.EN]: 'profile.language.english',
}

interface ResetLanguageButtonProps {
  readonly disabled?: boolean | undefined
  readonly onReset: () => void
}

function ResetLanguageButton({ disabled, onReset }: ResetLanguageButtonProps): ReactElement {
  const { t } = useTranslation()

  return (
    <ResetButton disabled={disabled} onClick={onReset}>
      {t('profile.language.reset')}
    </ResetButton>
  )
}

export function LanguageSection(props: LanguageSectionProps): ReactElement {
  const { t } = useTranslation()

  return (
    <SettingRow label={t('profile.language.heading')}>
      <ChoiceSegmentedControl
        label={t('profile.language.label')}
        value={props.selected}
        options={LANGUAGE_OPTIONS.map((language) => ({
          value: language,
          label: t(OPTION_LABEL[language]),
        }))}
        disabled={props.disabled}
        fullWidth
        onChange={props.onSelect}
      />
      <Group gap="sm" wrap="wrap">
        <Text size="xs" c="dimmed">
          {t('profile.language.default', {
            language: t(OPTION_LABEL[props.defaultLanguage]),
          })}
        </Text>
        {props.hasOwnChoice ? (
          <ResetLanguageButton disabled={props.disabled} onReset={props.onReset} />
        ) : null}
      </Group>
    </SettingRow>
  )
}
