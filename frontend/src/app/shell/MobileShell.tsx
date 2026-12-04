import { Anchor, Button, Drawer, Group, NavLink, Stack, Text, UnstyledButton } from '@mantine/core'
import { IconCalendar, IconDots, IconLogout, IconSettings } from '@tabler/icons-react'
import { Link } from '@tanstack/react-router'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { RoutePath } from '../../shared/routing/paths'
import styles from './shell.module.css'

interface MobileNavItemProps {
  readonly to: RoutePath
  readonly label: string
  readonly icon: ReactNode
  readonly active: boolean
}

function MobileNavItem({ to, label, icon, active }: MobileNavItemProps): ReactElement {
  return (
    <Anchor
      component={Link}
      to={to}
      underline="never"
      aria-current={active ? 'page' : undefined}
      className={styles.navItem}
    >
      {icon}
      <Text className={styles.navLabel} size="xs">
        {label}
      </Text>
    </Anchor>
  )
}

function MoreButton({ onOpen }: { readonly onOpen: () => void }): ReactElement {
  const { t } = useTranslation()
  return (
    <UnstyledButton className={styles.navButton} onClick={onOpen}>
      <IconDots className={styles.icon} aria-hidden />
      <Text size="xs">{t('shell.nav.more')}</Text>
    </UnstyledButton>
  )
}

interface MoreSheetProps {
  readonly opened: boolean
  readonly pathname: string
  readonly onClose: () => void
  readonly onLogout: () => void
}

export function MoreSheet({ opened, pathname, onClose, onLogout }: MoreSheetProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="bottom"
      title={t('shell.nav.more')}
      closeButtonProps={{ 'aria-label': t('common.close') }}
      padding="md"
    >
      <Stack gap="sm" className={styles.sheet}>
        <NavLink
          component={Link}
          to={RoutePath.SETTINGS}
          active={pathname === RoutePath.SETTINGS}
          label={t('shell.nav.settings')}
          leftSection={<IconSettings className={styles.icon} aria-hidden />}
          onClick={onClose}
          className={styles.touchTarget}
        />
        <Button
          variant="subtle"
          color="gray"
          fullWidth
          className={styles.touchTarget}
          leftSection={<IconLogout className={styles.icon} aria-hidden />}
          onClick={onLogout}
        >
          {t('shell.logout')}
        </Button>
      </Stack>
    </Drawer>
  )
}

interface MobileFooterProps {
  readonly pathname: string
  readonly onOpen: () => void
}

export function MobileFooter({ pathname, onOpen }: MobileFooterProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Group grow h="100%" gap="0">
      <MobileNavItem
        to={RoutePath.HOME}
        label={t('shell.nav.today')}
        icon={<IconCalendar className={styles.icon} aria-hidden />}
        active={pathname === RoutePath.HOME}
      />
      <MoreButton onOpen={onOpen} />
    </Group>
  )
}
