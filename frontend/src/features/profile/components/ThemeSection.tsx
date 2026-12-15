import { Group, Text, useMantineColorScheme } from '@mantine/core'
import { IconDeviceDesktop, IconMoon, IconSun } from '@tabler/icons-react'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ChoiceSegmentedControl, ResetButton, SettingRow } from '../../../shared/ui'

const THEME_OPTIONS = [
  {
    value: 'auto',
    label: 'profile.theme.auto',
    icon: <IconDeviceDesktop size="0.875rem" aria-hidden />,
  },
  { value: 'dark', label: 'profile.theme.dark', icon: <IconMoon size="0.875rem" aria-hidden /> },
  { value: 'light', label: 'profile.theme.light', icon: <IconSun size="0.875rem" aria-hidden /> },
] as const

function ThemeLabel({
  text,
  icon,
}: {
  readonly text: string
  readonly icon: ReactNode
}): ReactElement {
  return (
    <Group component="span" gap="0.375rem" wrap="nowrap" title={text}>
      {icon}
      {text}
    </Group>
  )
}

// The choice is persisted by MantineProvider's default color scheme manager;
// the section itself only reads and sets the scheme.
export function ThemeSection(): ReactElement {
  const { t } = useTranslation()
  const { colorScheme, setColorScheme, clearColorScheme } = useMantineColorScheme()

  return (
    <SettingRow label={t('profile.theme.heading')}>
      <ChoiceSegmentedControl
        label={t('profile.theme.label')}
        value={colorScheme}
        options={THEME_OPTIONS.map((option) => ({
          value: option.value,
          label: <ThemeLabel text={t(option.label)} icon={option.icon} />,
        }))}
        fullWidth
        onChange={setColorScheme}
      />
      <Group gap="sm" wrap="wrap">
        <Text size="xs" c="dimmed">
          {t('profile.theme.default')}
        </Text>
        <ResetButton label={t('profile.theme.resetLabel')} onClick={clearColorScheme}>
          {t('profile.theme.reset')}
        </ResetButton>
      </Group>
    </SettingRow>
  )
}
