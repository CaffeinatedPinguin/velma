import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { NoteListsScreen, NoteRoutePath } from '../features/notes'
import { appLayoutRoute } from './app'
import { noteListsSearchSchema } from './search'

function NoteListsRouteComponent(): ReactElement {
  const search = noteListsRoute.useSearch()
  const navigate = noteListsRoute.useNavigate()

  return (
    <NoteListsScreen
      newListFromSearch={search.new === '1'}
      onNewListClosed={() => {
        if (search.new === '1') {
          void navigate({ to: NoteRoutePath.LISTS, search: {}, replace: true })
        }
      }}
    />
  )
}

export const noteListsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: NoteRoutePath.LISTS,
  validateSearch: (search: Record<string, unknown>) => noteListsSearchSchema.parse(search),
  component: NoteListsRouteComponent,
})
