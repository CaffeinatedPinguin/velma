import { Button, NavLink, Stack, Text } from '@mantine/core'
import { IconCalendar, IconClock, IconLogout, IconSettings, IconTag } from '@tabler/icons-react'
import { Link } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { useLogout } from '../../features/auth'
import { TaskListsNav } from '../../features/tasks'
import { RoutePath } from '../../shared/routing/paths'
import styles from './shell.module.css'

function Brand(): ReactElement {
  const { t } = useTranslation()
  return (
    <Text fw={700} size="lg" px="xs">
      {t('common.appName')}
    </Text>
  )
}

function ShellNavigation({ pathname }: { readonly pathname: string }): ReactElement {
  const { t } = useTranslation()
  return (
    <Stack gap="xs" component="nav">
      <NavLink
        component={Link}
        to={RoutePath.TODAY}
        active={pathname === RoutePath.TODAY}
        label={t('shell.nav.today')}
        leftSection={<IconCalendar className={styles.icon} aria-hidden />}
      />
      <NavLink
        component={Link}
        to={RoutePath.UPCOMING}
        active={pathname === RoutePath.UPCOMING}
        label={t('shell.nav.upcoming')}
        leftSection={<IconClock className={styles.icon} aria-hidden />}
      />
      <TaskListsNav pathname={pathname} />
      <NavLink
        component={Link}
        to={RoutePath.TAGS}
        active={pathname === RoutePath.TAGS}
        label={t('shell.nav.tags')}
        leftSection={<IconTag className={styles.icon} aria-hidden />}
      />
      <NavLink
        component={Link}
        to={RoutePath.SETTINGS}
        active={pathname === RoutePath.SETTINGS}
        label={t('shell.nav.settings')}
        leftSection={<IconSettings className={styles.icon} aria-hidden />}
      />
    </Stack>
  )
}

function LogoutButton(): ReactElement {
  const { t } = useTranslation()
  const logout = useLogout()
  return (
    <Button
      variant="subtle"
      color="gray"
      fullWidth
      className={styles.touchTarget}
      leftSection={<IconLogout className={styles.icon} aria-hidden />}
      loading={logout.isPending}
      onClick={() => {
        logout.mutate()
      }}
    >
      {t('shell.logout')}
    </Button>
  )
}

// The sidebar content; AppShellLayout owns the single AppShell so the routed
// page keeps its state when the layout switches between desktop and phone.
export function DesktopSidebar({ pathname }: { readonly pathname: string }): ReactElement {
  return (
    <Stack h="100%" gap="xs">
      <Brand />
      <ShellNavigation pathname={pathname} />
      <Stack mt="auto">
        <LogoutButton />
      </Stack>
    </Stack>
  )
}
