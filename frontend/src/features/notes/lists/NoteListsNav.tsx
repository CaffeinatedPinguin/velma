import { Anchor, Button, NavLink, Skeleton } from '@mantine/core'
import { IconLock, IconPlus } from '@tabler/icons-react'
import { Link } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import { useNoteLists } from '../api/notes.queries'
import { noteListPath, NoteRoutePath, sortNoteLists } from '../model'
import styles from './lists.module.css'

interface NoteListsNavProps {
  readonly pathname: string
  readonly touch: boolean
  readonly onNavigate?: (() => void) | undefined
}

interface NavEntryProps {
  readonly to: string
  readonly label: string
  readonly active: boolean
  readonly touch: boolean
  readonly encrypted?: boolean | undefined
  readonly onNavigate?: (() => void) | undefined
}

function NavEntry(props: NavEntryProps): ReactElement {
  const { to, label, active, touch, encrypted, onNavigate } = props

  return (
    <NavLink
      component={Link}
      to={to}
      active={active}
      label={label}
      leftSection={encrypted === true ? <IconLock size="0.875rem" aria-hidden /> : null}
      style={touch ? { minHeight: TOUCH_TARGET_REM } : undefined}
      {...(onNavigate === undefined ? {} : { onClick: onNavigate })}
    />
  )
}

function ListsState({
  pending,
  failed,
  touch,
  onRetry,
}: {
  readonly pending: boolean
  readonly failed: boolean
  readonly touch: boolean
  readonly onRetry: () => void
}): ReactElement | null {
  const { t } = useTranslation()

  if (pending) {
    return <Skeleton height="0.75rem" width="60%" my="sm" mx="xs" />
  }

  if (!failed) {
    return null
  }

  return (
    <Button
      variant="subtle"
      size="compact-sm"
      className={styles.navRetry}
      onClick={onRetry}
      {...(touch ? { style: { minHeight: TOUCH_TARGET_REM } } : {})}
    >
      {t('notes.nav.retryLists')}
    </Button>
  )
}

function HeadingLink({
  touch,
  onNavigate,
}: {
  readonly touch: boolean
  readonly onNavigate?: (() => void) | undefined
}): ReactElement {
  const { t } = useTranslation()

  return (
    <Anchor
      component={Link}
      to={NoteRoutePath.LISTS}
      className={styles.navHeading}
      style={touch ? { minHeight: TOUCH_TARGET_REM } : undefined}
      {...(onNavigate === undefined ? {} : { onClick: onNavigate })}
    >
      {t('notes.nav.lists')}
    </Anchor>
  )
}

function NewListLink({
  touch,
  onNavigate,
}: {
  readonly touch: boolean
  readonly onNavigate?: (() => void) | undefined
}): ReactElement {
  const { t } = useTranslation()

  return (
    <NavLink
      label={t('notes.nav.newList')}
      leftSection={<IconPlus size="1rem" aria-hidden />}
      className={styles.navItem}
      style={touch ? { minHeight: TOUCH_TARGET_REM } : undefined}
      renderRoot={(rootProps) => (
        <Link {...rootProps} to={NoteRoutePath.LISTS} search={{ new: '1' }} />
      )}
      {...(onNavigate === undefined ? {} : { onClick: onNavigate })}
    />
  )
}

/** The note-list catalog: the Inbox is always first, then the person's lists. */
export function NoteListsNav({ pathname, touch, onNavigate }: NoteListsNavProps): ReactElement {
  const { t } = useTranslation()
  const lists = useNoteLists()
  const ordered = sortNoteLists(lists.data ?? [])

  return (
    <>
      <HeadingLink touch={touch} onNavigate={onNavigate} />
      <NavEntry
        to={NoteRoutePath.INBOX}
        label={t('notes.nav.inbox')}
        active={pathname === NoteRoutePath.INBOX}
        touch={touch}
        onNavigate={onNavigate}
      />
      <ListsState
        pending={lists.isPending}
        failed={lists.isError}
        touch={touch}
        onRetry={() => {
          void lists.refetch()
        }}
      />
      {ordered.map((list) => {
        const href = noteListPath(list.id)

        return (
          <NavEntry
            key={list.id}
            to={href}
            label={list.name}
            encrypted={list.encrypted}
            active={pathname === href}
            touch={touch}
            onNavigate={onNavigate}
          />
        )
      })}
      <NewListLink touch={touch} onNavigate={onNavigate} />
    </>
  )
}
