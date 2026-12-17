import { Button, NavLink, Skeleton, Stack, Text } from '@mantine/core'
import { Link } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import { useNoteLists } from '../api/notes.queries'
import { noteListPath, NoteRoutePath } from '../model'
import styles from '../notes.module.css'

interface NotesNavProps {
  readonly pathname: string
  readonly onNavigate?: (() => void) | undefined
  readonly touch?: boolean
}

interface NotesNavLinkProps {
  readonly to: string
  readonly label: string
  readonly active: boolean
  readonly touch: boolean
  readonly onNavigate?: (() => void) | undefined
}

function NotesNavLink({ to, label, active, touch, onNavigate }: NotesNavLinkProps): ReactElement {
  return (
    <NavLink
      component={Link}
      to={to}
      active={active}
      label={label}
      style={touch ? { minHeight: TOUCH_TARGET_REM } : undefined}
      {...(onNavigate === undefined ? {} : { onClick: onNavigate })}
    />
  )
}

function NotesLists({ pathname, touch = false, onNavigate }: NotesNavProps): ReactElement {
  const { t } = useTranslation()
  const lists = useNoteLists()
  if (lists.isPending) {
    return <Skeleton height="0.75rem" width="60%" my="sm" mx="xs" />
  }
  if (lists.isError) {
    return (
      <Button
        variant="subtle"
        size="compact-sm"
        className={styles.navRetry}
        onClick={() => {
          void lists.refetch()
        }}
        {...(touch ? { style: { minHeight: TOUCH_TARGET_REM } } : {})}
      >
        {t('notes.nav.retryLists')}
      </Button>
    )
  }
  return (
    <>
      {lists.data.map((list) => {
        const href = noteListPath(list.id)
        return (
          <NotesNavLink
            key={list.id}
            to={href}
            label={list.name}
            active={pathname === href}
            touch={touch}
            onNavigate={onNavigate}
          />
        )
      })}
    </>
  )
}

export function NotesNav({ pathname, touch = false, onNavigate }: NotesNavProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Stack gap="0" component="nav" aria-label={t('notes.nav.module')}>
      <NotesNavLink
        to={NoteRoutePath.NOTES}
        label={t('notes.nav.all')}
        active={pathname === NoteRoutePath.NOTES}
        touch={touch}
        onNavigate={onNavigate}
      />
      <NotesNavLink
        to={NoteRoutePath.INBOX}
        label={t('notes.nav.inbox')}
        active={pathname === NoteRoutePath.INBOX}
        touch={touch}
        onNavigate={onNavigate}
      />
      <Text className={styles.navHeading}>{t('notes.nav.lists')}</Text>
      <NotesLists pathname={pathname} touch={touch} onNavigate={onNavigate} />
    </Stack>
  )
}
