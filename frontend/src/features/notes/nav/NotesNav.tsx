import { NavLink, Stack } from '@mantine/core'
import { Link } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import { NoteRoutePath } from '../model'
import { NoteListsNav } from '../lists/NoteListsNav'

interface NotesNavProps {
  readonly pathname: string
  readonly onNavigate?: (() => void) | undefined
  readonly touch?: boolean
}

function AllNotesLink({
  pathname,
  touch,
  onNavigate,
}: {
  readonly pathname: string
  readonly touch: boolean
  readonly onNavigate?: (() => void) | undefined
}): ReactElement {
  const { t } = useTranslation()

  return (
    <NavLink
      component={Link}
      to={NoteRoutePath.NOTES}
      active={pathname === NoteRoutePath.NOTES}
      label={t('notes.nav.all')}
      style={touch ? { minHeight: TOUCH_TARGET_REM } : undefined}
      {...(onNavigate === undefined ? {} : { onClick: onNavigate })}
    />
  )
}

export function NotesNav({ pathname, touch = false, onNavigate }: NotesNavProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="0" component="nav" aria-label={t('notes.nav.lists')}>
      <AllNotesLink pathname={pathname} touch={touch} onNavigate={onNavigate} />
      <NoteListsNav pathname={pathname} touch={touch} onNavigate={onNavigate} />
    </Stack>
  )
}
