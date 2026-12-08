import { Button, Group, Text, useMantineColorScheme } from '@mantine/core'
import { IconMoon, IconSun } from '@tabler/icons-react'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ChoiceSegmentedControl, SettingRow, TOUCH_TARGET_REM } from '../../../shared/ui'

const THEME_OPTIONS = [
  { value: 'auto', label: 'profile.theme.auto', icon: null },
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
    <>
      {icon === null ? null : <span title={text}>{icon}</span>}
      {text}
    </>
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
        <Button
          variant="subtle"
          aria-label={t('profile.theme.resetLabel')}
          onClick={clearColorScheme}
          style={{ minHeight: TOUCH_TARGET_REM }}
        >
          {t('profile.theme.reset')}
        </Button>
      </Group>
    </SettingRow>
  )
}
