import { AppShell, Group, Text } from '@mantine/core'
import { useDisclosure, useMediaQuery } from '@mantine/hooks'
import { Outlet, useRouterState } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { useLogout } from '../../features/auth'
import { DesktopSidebar } from './DesktopShell'
import { MobileFooter, MoreSheet } from './MobileShell'
import styles from './shell.module.css'

// AppShell writes its --app-shell-* variables on :root, so props point at the
// custom properties shell.module.css defines there instead of carrying a
// number. The media query stays JS: it decides which chrome is rendered.
const MOBILE_QUERY = '(max-width: 47.99em)'

function edgeLayout(isMobile: boolean) {
  return isMobile
    ? { footer: { height: 'var(--shell-footer-height)' } }
    : { navbar: { width: 'var(--shell-navbar-width)', breakpoint: 'sm' as const } }
}

function ShellHeader({ isMobile }: { readonly isMobile: boolean }): ReactElement {
  const { t } = useTranslation()
  return (
    <AppShell.Header className={styles.header}>
      {isMobile ? (
        <Group h="100%">
          <Text fw={600}>{t('common.appName')}</Text>
        </Group>
      ) : null}
    </AppShell.Header>
  )
}

interface PhoneChromeProps {
  readonly opened: boolean
  readonly pathname: string
  readonly onOpen: () => void
  readonly onClose: () => void
  readonly onLogout: () => void
}

function PhoneChrome(props: PhoneChromeProps): ReactElement {
  return (
    <>
      <AppShell.Footer className={styles.footer}>
        <MobileFooter pathname={props.pathname} onOpen={props.onOpen} />
      </AppShell.Footer>
      <MoreSheet
        opened={props.opened}
        pathname={props.pathname}
        onClose={props.onClose}
        onLogout={props.onLogout}
      />
    </>
  )
}

function ShellContent(): ReactElement {
  return (
    <AppShell.Main>
      <div className={styles.content}>
        <Outlet />
      </div>
    </AppShell.Main>
  )
}

// One AppShell owns the guarded layout; only the sidebar, the phone footer and
// the "More" sheet are conditional. Keeping a single stable AppShell.Main means
// a viewport change does not remount the routed page and its draft state
// (ADR 0008, "Mobile i edytory"). The header bar stays on desktop, while the
// phone shows the application name; the page owns its own title.
export function AppShellLayout(): ReactElement {
  // This is a SPA without SSR: read the media query in the first render instead
  // of rendering the desktop variant until an effect flips the layout.
  const isMobile = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const [opened, { open, close }] = useDisclosure(false)
  const logout = useLogout()
  const pathname = useRouterState({ select: (state) => state.location.pathname })

  return (
    <AppShell
      layout={isMobile ? 'default' : 'alt'}
      header={{ height: 'var(--shell-header-height)' }}
      padding="md"
      {...edgeLayout(isMobile)}
    >
      <ShellHeader isMobile={isMobile} />
      {isMobile ? null : (
        <AppShell.Navbar className={styles.navbar}>
          <DesktopSidebar pathname={pathname} />
        </AppShell.Navbar>
      )}
      <ShellContent />
      {isMobile ? (
        <PhoneChrome
          opened={opened}
          pathname={pathname}
          onOpen={open}
          onClose={close}
          onLogout={() => {
            close()
            logout.mutate()
          }}
        />
      ) : null}
    </AppShell>
  )
}
