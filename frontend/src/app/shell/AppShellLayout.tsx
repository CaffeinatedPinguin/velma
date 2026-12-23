import { AppShell, Group } from '@mantine/core'
import { useDisclosure, useMediaQuery } from '@mantine/hooks'
import { Outlet, useRouterState } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useEffect, useState } from 'react'
import { useLogout, useMe, useSessionIdentityGuard } from '../../features/auth'
import {
  GlobalAppendDialog,
  isNoteListId,
  NoteCreateHost,
  NoteRoutePath,
  resetActiveNoteList,
} from '../../features/notes'
import { DesktopSearch } from '../../features/search'
import { TaskCreateEditor } from '../../features/tasks'
import { LockButton, SessionWatcher, currentSession, subscribeSession } from '../../features/vault'
import { RoutePath } from '../../shared/routing/paths'
import { DiscardChangesDialog, HeaderSlotProvider } from '../../shared/ui'
import { DesktopAddAction, DesktopSidebar } from './DesktopShell'
import { MobileNavSheet } from './MobileNavSheet'
import { MobileFooter, MoreSheet } from './MobileShell'
import { AddSheet } from './QuickAddSheet'
import { useGlobalEditors } from './useGlobalEditors'
import type { GlobalEditors } from './useGlobalEditors'
import styles from './shell.module.css'

// AppShell writes its --app-shell-* variables on :root, so props point at the
// custom properties shell.module.css defines there instead of carrying a
// number. The media query stays JS: it decides which chrome is rendered.
const MOBILE_QUERY = '(max-width: 47.99em)'
const LIST_PREFIX = `${RoutePath.LISTS}/`
const NOTE_PREFIX = `${NoteRoutePath.NOTES}/`
const INBOX_SEGMENT = 'inbox'
const NOTE_LISTS_SEGMENT = 'lists'

function edgeLayout(isMobile: boolean) {
  if (!isMobile) {
    return {
      header: { height: 'var(--shell-header-height)' },
      navbar: { width: 'var(--shell-navbar-width)', breakpoint: 'sm' as const },
    }
  }

  return { footer: { height: 'var(--shell-footer-height)' } }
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

function openNoteListId(pathname: string): string | null {
  if (!pathname.startsWith(NOTE_PREFIX)) {
    return null
  }

  const [segment = ''] = pathname.slice(NOTE_PREFIX.length).split('/')

  if (segment === '' || segment === INBOX_SEGMENT || segment === NOTE_LISTS_SEGMENT) {
    return null
  }

  const listId = decodeURIComponent(segment)

  return isNoteListId(listId) ? listId : null
}

interface ShellHeaderProps {
  readonly onAddTask: () => void
  readonly onAddNote: () => void
  readonly onAppendNote: () => void
}

function HeaderLock(): ReactElement | null {
  const me = useMe()

  return me.data === undefined ? null : <LockButton personId={me.data.id} />
}

function ShellHeader({ onAddTask, onAddNote, onAppendNote }: ShellHeaderProps): ReactElement {
  return (
    <AppShell.Header className={styles.header}>
      <Group h="100%" w="100%" justify="space-between" wrap="nowrap">
        <DesktopSearch />
        <Group gap="xs" wrap="nowrap">
          <HeaderLock />
          <DesktopAddAction
            onAddTask={onAddTask}
            onAddNote={onAddNote}
            onAppendNote={onAppendNote}
          />
        </Group>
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
  readonly onCreateTask: () => void
  readonly onCreateNote: () => void
  readonly onAppendNote: () => void
}

function PhoneChrome({
  onCreateTask,
  onCreateNote,
  onAppendNote,
  ...props
}: PhoneChromeProps): ReactElement {
  const [addOpened, { open: openAdd, close: closeAdd }] = useDisclosure(false)
  const [listsOpened, { open: openLists, close: closeLists }] = useDisclosure(false)

  return (
    <>
      <AppShell.Footer className={styles.footer}>
        <MobileFooter
          pathname={props.pathname}
          onLists={openLists}
          onOpen={props.onOpen}
          onAdd={openAdd}
        />
      </AppShell.Footer>
      <MobileNavSheet opened={listsOpened} pathname={props.pathname} onClose={closeLists} />
      <MoreSheet
        opened={props.opened}
        pathname={props.pathname}
        onClose={props.onClose}
        onLogout={props.onLogout}
      />
      <AddSheet
        opened={addOpened}
        onClose={closeAdd}
        onTask={onCreateTask}
        onNote={onCreateNote}
        onAppendNote={onAppendNote}
      />
    </>
  )
}

interface ShellMainProps {
  readonly chrome: ShellChrome
}

/**
 * The global create editors read the person's zone themselves, so the shell owns
 * no date. The layout stays around the routed page even while an editor is
 * closed, so opening it neither remounts the page nor moves the shell.
 */
function ShellMain({ chrome }: ShellMainProps): ReactElement {
  const me = useMe()
  const creatingTask = chrome.creatingTask && me.data !== undefined

  return (
    <AppShell.Main>
      <NoteCreateHost
        creating={chrome.noteCreating && me.data !== undefined}
        listId={openNoteListId(chrome.pathname)}
        onClose={chrome.closeNote}
        onDirtyChange={chrome.setNoteDirty}
      >
        <TaskCreateEditor
          creating={creatingTask}
          listId={openListId(chrome.pathname)}
          timeZone={me.data?.timeZone ?? ''}
          onClose={chrome.closeTask}
          onDirtyChange={chrome.setTaskDirty}
        >
          <div className={styles.content}>
            <HeaderSlotProvider value={chrome.isMobile ? <HeaderLock /> : null}>
              <Outlet />
            </HeaderSlotProvider>
          </div>
        </TaskCreateEditor>
      </NoteCreateHost>
      {chrome.appendOpened ? <GlobalAppendDialog onClose={chrome.closeAppend} /> : null}
    </AppShell.Main>
  )
}

interface ShellChrome extends GlobalEditors {
  readonly isMobile: boolean
  readonly pathname: string
  readonly moreOpened: boolean
  readonly openMore: () => void
  readonly closeMore: () => void
  readonly appendOpened: boolean
  readonly openAppend: () => void
  readonly closeAppend: () => void
  readonly logout: () => void
}

/** The shell state the layout needs; one hook keeps the JSX short. */
function useShellChrome(): ShellChrome {
  const isMobile = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const [moreOpened, { open: openMore, close: closeMore }] = useDisclosure(false)
  const [appendOpened, { open: openAppend, close: closeAppend }] = useDisclosure(false)
  const editors = useGlobalEditors()
  const logout = useLogout()
  const pathname = useRouterState({ select: (state) => state.location.pathname })

  return {
    ...editors,
    isMobile,
    pathname,
    moreOpened,
    openMore,
    closeMore,
    appendOpened,
    openAppend,
    closeAppend,
    logout: () => {
      closeMore()
      logout.mutate()
    },
  }
}

/** The global note editors are not part of a notes screen, so a lock closes them here. */
function useCloseNoteEditorsOnLock({ closeNote, closeAppend }: ShellChrome): void {
  useEffect(
    () =>
      subscribeSession(() => {
        if (currentSession() === null) {
          closeNote()
          closeAppend()
        }
      }),
    [closeNote, closeAppend],
  )
}

function DesktopChrome({ chrome }: { readonly chrome: ShellChrome }): ReactElement | null {
  if (chrome.isMobile) {
    return null
  }

  return (
    <>
      <ShellHeader
        onAddTask={chrome.createTask}
        onAddNote={chrome.createNote}
        onAppendNote={chrome.openAppend}
      />
      <AppShell.Navbar className={styles.navbar}>
        <DesktopSidebar pathname={chrome.pathname} />
      </AppShell.Navbar>
    </>
  )
}

function PhoneShellChrome({ chrome }: { readonly chrome: ShellChrome }): ReactElement | null {
  if (!chrome.isMobile) {
    return null
  }

  return (
    <PhoneChrome
      opened={chrome.moreOpened}
      pathname={chrome.pathname}
      onOpen={chrome.openMore}
      onClose={chrome.closeMore}
      onLogout={chrome.logout}
      onCreateTask={chrome.createTask}
      onCreateNote={chrome.createNote}
      onAppendNote={chrome.openAppend}
    />
  )
}

// One AppShell owns the guarded layout; only the sidebar, the phone footer and
// the "More" sheet are conditional. Keeping a single stable AppShell.Main means
// a viewport change does not remount the routed page and its draft state
// (ADR 0008, "Mobile i edytory"). The header bar is desktop only: on the phone
// the page's own header is the top bar.
export function AppShellLayout(): ReactElement {
  // The guard proved who is signed in; the watcher notices when another tab
  // replaces that person and the cache must go.
  useSessionIdentityGuard()
  useState(() => {
    resetActiveNoteList()

    return null
  })
  // This is a SPA without SSR: read the media query in the first render instead
  // of rendering the desktop variant until an effect flips the layout.
  const chrome = useShellChrome()
  const me = useMe()

  useCloseNoteEditorsOnLock(chrome)

  return (
    <>
      <SessionWatcher personId={me.data?.id} />
      <AppShell
        layout={chrome.isMobile ? 'default' : 'alt'}
        padding="md"
        {...edgeLayout(chrome.isMobile)}
      >
        <DesktopChrome chrome={chrome} />
        <ShellMain chrome={chrome} />
        <PhoneShellChrome chrome={chrome} />
      </AppShell>
      {chrome.pendingSwitch === null ? null : (
        <DiscardChangesDialog onCancel={chrome.cancelSwitch} onDiscard={chrome.confirmSwitch} />
      )}
    </>
  )
}
