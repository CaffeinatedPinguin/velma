import { Stack, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { privateSessionConfig } from '../../../shared/config'
import { ChoiceSegmentedControl } from '../../../shared/ui'

interface DurationChoiceProps {
  readonly minutes: number
  readonly onChange: (minutes: number) => void
}

export function DurationChoice({ minutes, onChange }: DurationChoiceProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="0.25rem">
      <Text size="sm" fw={500}>
        {t('vault.duration')}
      </Text>
      <ChoiceSegmentedControl
        label={t('vault.duration')}
        value={String(minutes)}
        options={privateSessionConfig.minutes.map((value) => ({
          value: String(value),
          label: t('vault.minutes', { count: value }),
        }))}
        fullWidth
        onChange={(value) => {
          onChange(Number(value))
        }}
      />
    </Stack>
  )
}
