import { createRoute, notFound } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { isNoteListId, NoteRoutePath, NotesScreen, NoteScopeKind } from '../features/notes'
import { appLayoutRoute } from './app'

function NoteListPage(): ReactElement {
  const { listId } = noteListDetailRoute.useParams()
  return <NotesScreen scope={{ kind: NoteScopeKind.LIST, listId }} />
}

export const noteListDetailRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: NoteRoutePath.LIST,
  beforeLoad: ({ params }) => {
    if (!isNoteListId(params.listId)) {
      notFound({ throw: true })
    }
  },
  component: NoteListPage,
})
