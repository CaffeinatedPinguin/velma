import { AppShell, Button, Group, NavLink, Stack, Text } from '@mantine/core'
import { IconCalendar, IconLogout, IconSettings } from '@tabler/icons-react'
import { Link, Outlet, useRouterState } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { useLogout } from '../../features/auth'
import { RoutePath } from '../../shared/routing/paths'
import { TOUCH_TARGET_REM } from '../../shared/ui'
import { HEADER_HEIGHT, ICON_SIZE, NAVBAR_WIDTH } from './constants'

export interface ShellProps {
  readonly title: string
}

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
        to={RoutePath.HOME}
        active={pathname === RoutePath.HOME}
        label={t('shell.nav.today')}
        leftSection={<IconCalendar size={ICON_SIZE} aria-hidden />}
      />
      <NavLink
        component={Link}
        to={RoutePath.SETTINGS}
        active={pathname === RoutePath.SETTINGS}
        label={t('shell.nav.settings')}
        leftSection={<IconSettings size={ICON_SIZE} aria-hidden />}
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
      leftSection={<IconLogout size={ICON_SIZE} aria-hidden />}
      loading={logout.isPending}
      onClick={() => {
        logout.mutate()
      }}
      style={{ minHeight: TOUCH_TARGET_REM }}
    >
      {t('shell.logout')}
    </Button>
  )
}

// Desktop: the sidebar starts at the top, the top bar starts to its right and the
// guarded page renders in the remaining area (ui-ux.md, section 1).
export function DesktopShell({ title }: ShellProps): ReactElement {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  return (
    <AppShell
      layout="alt"
      header={{ height: HEADER_HEIGHT }}
      navbar={{ width: NAVBAR_WIDTH, breakpoint: 'sm' }}
      padding="md"
    >
      <AppShell.Navbar p="sm">
        <Stack h="100%" gap="xs">
          <Brand />
          <ShellNavigation pathname={pathname} />
          <Stack mt="auto">
            <LogoutButton />
          </Stack>
        </Stack>
      </AppShell.Navbar>
      <AppShell.Header>
        <Group h="100%" px="md">
          <Text fw={600}>{title}</Text>
        </Group>
      </AppShell.Header>
      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  )
}
