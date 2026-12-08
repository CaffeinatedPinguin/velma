import { AppShell, Group, Text } from '@mantine/core'
import { useDisclosure, useMediaQuery } from '@mantine/hooks'
import { Outlet, useRouterState } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLogout, useMe } from '../../features/auth'
import { TaskCreateEditor } from '../../features/tasks'
import { RoutePath } from '../../shared/routing/paths'
import { DesktopAddAction, DesktopSidebar } from './DesktopShell'
import { MobileFooter, MoreSheet } from './MobileShell'
import { AddSheet } from './QuickAddSheet'
import styles from './shell.module.css'

// AppShell writes its --app-shell-* variables on :root, so props point at the
// custom properties shell.module.css defines there instead of carrying a
// number. The media query stays JS: it decides which chrome is rendered.
const MOBILE_QUERY = '(max-width: 47.99em)'
const LIST_PREFIX = `${RoutePath.LISTS}/`
const INBOX_SEGMENT = 'inbox'

function edgeLayout(isMobile: boolean) {
  return isMobile
    ? { footer: { height: 'var(--shell-footer-height)' } }
    : { navbar: { width: 'var(--shell-navbar-width)', breakpoint: 'sm' as const } }
}

/** The list the page shows now, so the create editor starts on it; the Inbox has no id. */
function openListId(pathname: string): string | null {
  if (!pathname.startsWith(LIST_PREFIX)) {
    return null
  }
  const [segment = ''] = pathname.slice(LIST_PREFIX.length).split('/')
  if (segment === '' || segment === INBOX_SEGMENT) {
    return null
  }
  return decodeURIComponent(segment)
}

function ShellHeader({
  isMobile,
  onAdd,
}: {
  readonly isMobile: boolean
  readonly onAdd: () => void
}): ReactElement {
  const { t } = useTranslation()
  return (
    <AppShell.Header className={styles.header}>
      <Group h="100%" justify={isMobile ? 'flex-start' : 'flex-end'}>
        {isMobile ? (
          <Text fw={600}>{t('common.appName')}</Text>
        ) : (
          <DesktopAddAction onAdd={onAdd} />
        )}
      </Group>
    </AppShell.Header>
  )
}

interface PhoneChromeProps {
  readonly opened: boolean
  readonly pathname: string
  readonly onOpen: () => void
  readonly onClose: () => void
  readonly onLogout: () => void
  readonly onCreate: () => void
}

function PhoneChrome({ onCreate, ...props }: PhoneChromeProps): ReactElement {
  const [addOpened, { open: openAdd, close: closeAdd }] = useDisclosure(false)
  return (
    <>
      <AppShell.Footer className={styles.footer}>
        <MobileFooter pathname={props.pathname} onOpen={props.onOpen} onAdd={openAdd} />
      </AppShell.Footer>
      <MoreSheet
        opened={props.opened}
        pathname={props.pathname}
        onClose={props.onClose}
        onLogout={props.onLogout}
      />
      <AddSheet opened={addOpened} onClose={closeAdd} onTask={onCreate} />
    </>
  )
}

interface ShellMainProps {
  readonly creating: boolean
  readonly listId: string | null
  readonly onClose: () => void
}

/**
 * The global create editor reads the person's zone itself, so the shell owns no
 * date. The layout stays around the routed page even while the editor is
 * closed, so opening it neither remounts the page nor moves the shell.
 */
function ShellMain({ creating, listId, onClose }: ShellMainProps): ReactElement {
  const me = useMe()
  return (
    <AppShell.Main>
      <TaskCreateEditor
        creating={creating && me.data !== undefined}
        listId={listId}
        timeZone={me.data?.timeZone ?? ''}
        onClose={onClose}
      >
        <div className={styles.content}>
          <Outlet />
        </div>
      </TaskCreateEditor>
    </AppShell.Main>
  )
}

interface ShellChrome {
  readonly isMobile: boolean
  readonly pathname: string
  readonly moreOpened: boolean
  readonly openMore: () => void
  readonly closeMore: () => void
  readonly creating: boolean
  readonly createTask: () => void
  readonly closeCreate: () => void
  readonly logout: () => void
}

/** The shell state the layout needs; one hook keeps the JSX short. */
function useShellChrome(): ShellChrome {
  const isMobile = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const [moreOpened, { open: openMore, close: closeMore }] = useDisclosure(false)
  const [creating, setCreating] = useState(false)
  const logout = useLogout()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  return {
    isMobile,
    pathname,
    moreOpened,
    openMore,
    closeMore,
    creating,
    createTask: () => {
      setCreating(true)
    },
    closeCreate: () => {
      setCreating(false)
    },
    logout: () => {
      closeMore()
      logout.mutate()
    },
  }
}

// One AppShell owns the guarded layout; only the sidebar, the phone footer and
// the "More" sheet are conditional. Keeping a single stable AppShell.Main means
// a viewport change does not remount the routed page and its draft state
// (ADR 0008, "Mobile i edytory"). The header bar stays on desktop, while the
// phone shows the application name; the page owns its own title.
export function AppShellLayout(): ReactElement {
  // This is a SPA without SSR: read the media query in the first render instead
  // of rendering the desktop variant until an effect flips the layout.
  const chrome = useShellChrome()
  return (
    <AppShell
      layout={chrome.isMobile ? 'default' : 'alt'}
      header={{ height: 'var(--shell-header-height)' }}
      padding="md"
      {...edgeLayout(chrome.isMobile)}
    >
      <ShellHeader isMobile={chrome.isMobile} onAdd={chrome.createTask} />
      {chrome.isMobile ? null : (
        <AppShell.Navbar className={styles.navbar}>
          <DesktopSidebar pathname={chrome.pathname} />
        </AppShell.Navbar>
      )}
      <ShellMain
        creating={chrome.creating}
        listId={openListId(chrome.pathname)}
        onClose={chrome.closeCreate}
      />
      {chrome.isMobile ? (
        <PhoneChrome
          opened={chrome.moreOpened}
          pathname={chrome.pathname}
          onOpen={chrome.openMore}
          onClose={chrome.closeMore}
          onLogout={chrome.logout}
          onCreate={chrome.createTask}
        />
      ) : null}
    </AppShell>
  )
}
