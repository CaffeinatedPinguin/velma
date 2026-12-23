import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { ALL_NOTES_SCOPE, NoteRoutePath, NotesScreen } from '../features/notes'
import { appLayoutRoute } from './app'
import { noteViewSearchSchema } from './search'

function NotesPage(): ReactElement {
  const search = notesRoute.useSearch()

  return <NotesScreen scope={ALL_NOTES_SCOPE} initialNoteId={search.note ?? null} />
}

export const notesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: NoteRoutePath.NOTES,
  validateSearch: (search: Record<string, unknown>) => noteViewSearchSchema.parse(search),
  component: NotesPage,
})
