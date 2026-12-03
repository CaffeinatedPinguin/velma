import {
  Anchor,
  AppShell,
  Button,
  Drawer,
  Group,
  NavLink,
  Stack,
  Text,
  UnstyledButton,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { IconCalendar, IconDots, IconLogout, IconSettings } from '@tabler/icons-react'
import { Link, Outlet, useRouterState } from '@tanstack/react-router'
import type { CSSProperties, ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useLogout } from '../../features/auth'
import { RoutePath } from '../../shared/routing/paths'
import { TOUCH_TARGET_REM } from '../../shared/ui'
import {
  ACTIVE_FONT_WEIGHT,
  HEADER_HEIGHT,
  ICON_SIZE,
  INACTIVE_FONT_WEIGHT,
  MOBILE_FOOTER_HEIGHT,
} from './constants'
import type { ShellProps } from './DesktopShell'

const NAV_ITEM_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '0.125rem',
  minHeight: TOUCH_TARGET_REM,
}

interface MobileNavItemProps {
  readonly to: RoutePath
  readonly label: string
  readonly icon: ReactNode
  readonly active: boolean
}

function MobileNavItem({ to, label, icon, active }: MobileNavItemProps): ReactElement {
  const color = active ? 'var(--mantine-primary-color-filled)' : 'var(--mantine-color-dimmed)'
  return (
    <Anchor
      component={Link}
      to={to}
      underline="never"
      aria-current={active ? 'page' : undefined}
      c={color}
      style={NAV_ITEM_STYLE}
    >
      {icon}
      <Text size="xs" fw={active ? ACTIVE_FONT_WEIGHT : INACTIVE_FONT_WEIGHT}>
        {label}
      </Text>
    </Anchor>
  )
}

function MoreButton({ onOpen }: { readonly onOpen: () => void }): ReactElement {
  const { t } = useTranslation()
  return (
    <UnstyledButton
      onClick={onOpen}
      style={{ ...NAV_ITEM_STYLE, color: 'var(--mantine-color-dimmed)' }}
    >
      <IconDots size={ICON_SIZE} aria-hidden />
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

function MoreSheet({ opened, pathname, onClose, onLogout }: MoreSheetProps): ReactElement {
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
      <Stack gap="sm">
        <NavLink
          component={Link}
          to={RoutePath.SETTINGS}
          active={pathname === RoutePath.SETTINGS}
          label={t('shell.nav.settings')}
          leftSection={<IconSettings size={ICON_SIZE} aria-hidden />}
          onClick={onClose}
          style={{ minHeight: TOUCH_TARGET_REM }}
        />
        <Button
          variant="subtle"
          color="gray"
          fullWidth
          leftSection={<IconLogout size={ICON_SIZE} aria-hidden />}
          onClick={onLogout}
          style={{ minHeight: TOUCH_TARGET_REM }}
        >
          {t('shell.logout')}
        </Button>
      </Stack>
    </Drawer>
  )
}

function MobileFooter({
  pathname,
  onOpen,
}: {
  readonly pathname: string
  readonly onOpen: () => void
}): ReactElement {
  const { t } = useTranslation()
  return (
    <AppShell.Footer>
      <Group grow h="100%" gap="0">
        <MobileNavItem
          to={RoutePath.HOME}
          label={t('shell.nav.today')}
          icon={<IconCalendar size={ICON_SIZE} aria-hidden />}
          active={pathname === RoutePath.HOME}
        />
        <MoreButton onOpen={onOpen} />
      </Group>
    </AppShell.Footer>
  )
}

// Phone: one adaptive layout with a bottom bar (Today / More) and a "More" sheet
// holding Settings and sign-out; the sheet handles Escape and focus return
// (ui-ux.md, sections 1 and 6).
export function MobileShell({ title }: ShellProps): ReactElement {
  const [opened, { open, close }] = useDisclosure(false)
  const logout = useLogout()
  const pathname = useRouterState({ select: (state) => state.location.pathname })

  return (
    <AppShell
      header={{ height: HEADER_HEIGHT }}
      footer={{ height: MOBILE_FOOTER_HEIGHT }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md">
          <Text fw={600}>{title}</Text>
        </Group>
      </AppShell.Header>
      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
      <MobileFooter pathname={pathname} onOpen={open} />
      <MoreSheet
        opened={opened}
        pathname={pathname}
        onClose={close}
        onLogout={() => {
          close()
          logout.mutate()
        }}
      />
    </AppShell>
  )
}
