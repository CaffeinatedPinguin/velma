import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { NoteRoutePath, NotesScreen, NoteScopeKind } from '../features/notes'
import { appLayoutRoute } from './app'
import { noteViewSearchSchema } from './search'
import { requireNoteList } from './guards'

function NoteListPage(): ReactElement {
  const { listId } = noteListDetailRoute.useParams()
  const search = noteListDetailRoute.useSearch()

  return (
    <NotesScreen scope={{ kind: NoteScopeKind.LIST, listId }} initialNoteId={search.note ?? null} />
  )
}

export const noteListDetailRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: NoteRoutePath.LIST,
  validateSearch: (search: Record<string, unknown>) => noteViewSearchSchema.parse(search),
  beforeLoad: requireNoteList,
  component: NoteListPage,
})
