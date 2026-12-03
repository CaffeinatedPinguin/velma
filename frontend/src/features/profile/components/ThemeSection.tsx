import { Button, Group, Stack, Text, useMantineColorScheme } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { ChoiceSegmentedControl, TOUCH_TARGET_REM } from '../../../shared/ui'

const THEME_OPTIONS = [
  { value: 'auto', label: 'profile.theme.auto' },
  { value: 'dark', label: 'profile.theme.dark' },
  { value: 'light', label: 'profile.theme.light' },
] as const

// The choice is persisted by MantineProvider's default color scheme manager;
// the section itself only reads and sets the scheme.
export function ThemeSection(): ReactElement {
  const { t } = useTranslation()
  const { colorScheme, setColorScheme, clearColorScheme } = useMantineColorScheme()

  return (
    <Stack gap="sm">
      <Text fw={500}>{t('profile.theme.heading')}</Text>
      <ChoiceSegmentedControl
        label={t('profile.theme.label')}
        value={colorScheme}
        options={THEME_OPTIONS.map((option) => ({ value: option.value, label: t(option.label) }))}
        onChange={setColorScheme}
      />
      <Group gap="sm" wrap="wrap">
        <Text size="sm" c="dimmed">
          {t('profile.theme.default')}
        </Text>
        <Button
          variant="subtle"
          aria-label={t('profile.theme.resetLabel')}
          onClick={clearColorScheme}
          style={{ minHeight: TOUCH_TARGET_REM }}
        >
          {t('profile.theme.reset')}
        </Button>
      </Group>
    </Stack>
  )
}
