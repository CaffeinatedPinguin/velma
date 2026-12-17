import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { INBOX_NOTES_SCOPE, NoteRoutePath, NotesScreen } from '../features/notes'
import { appLayoutRoute } from './app'

function NotesInboxPage(): ReactElement {
  return <NotesScreen scope={INBOX_NOTES_SCOPE} />
}

export const notesInboxRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: NoteRoutePath.INBOX,
  component: NotesInboxPage,
})
