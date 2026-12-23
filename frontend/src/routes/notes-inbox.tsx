import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { INBOX_NOTES_SCOPE, NoteRoutePath, NotesScreen } from '../features/notes'
import { appLayoutRoute } from './app'
import { noteViewSearchSchema } from './search'

function NotesInboxPage(): ReactElement {
  const search = notesInboxRoute.useSearch()

  return <NotesScreen scope={INBOX_NOTES_SCOPE} initialNoteId={search.note ?? null} />
}

export const notesInboxRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: NoteRoutePath.INBOX,
  validateSearch: (search: Record<string, unknown>) => noteViewSearchSchema.parse(search),
  component: NotesInboxPage,
})
