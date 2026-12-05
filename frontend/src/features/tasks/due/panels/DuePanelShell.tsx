import { Drawer, Group, Paper, Stack, Text } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import styles from '../../due.module.css'

const PANEL_WIDTH = '20rem'

interface DuePanelShellProps {
  readonly title: string
  readonly subtitle: string
  readonly children: ReactNode
}

interface DuePanelDrawerProps extends DuePanelShellProps {
  readonly onClose: () => void
}

function PanelHeading({ title, subtitle }: { title: string; subtitle: string }): ReactElement {
  return (
    <Group justify="space-between" align="baseline" gap="xs">
      <Text fw={600}>{title}</Text>
      <Text size="xs" c="dimmed">
        {subtitle}
      </Text>
    </Group>
  )
}

// Desktop: a card beside the main sheet, without a second overlay or focus trap.
export function DuePanelCard({ title, subtitle, children }: DuePanelShellProps): ReactElement {
  return (
    <Paper
      component="section"
      role="region"
      aria-label={title}
      withBorder
      shadow="md"
      p="md"
      w={PANEL_WIDTH}
      className={styles.panel}
    >
      <Stack gap="md">
        <PanelHeading title={title} subtitle={subtitle} />
        {children}
      </Stack>
    </Paper>
  )
}

// Phone: the nested panel is a bottom sheet above the main one, as in the mockup.
export function DuePanelDrawer({
  title,
  subtitle,
  onClose,
  children,
}: DuePanelDrawerProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Drawer
      opened
      onClose={onClose}
      position="bottom"
      padding="md"
      closeButtonProps={{ 'aria-label': t('common.close') }}
      title={title}
    >
      <Stack gap="md">
        <Text size="xs" c="dimmed">
          {subtitle}
        </Text>
        {children}
      </Stack>
    </Drawer>
  )
}
