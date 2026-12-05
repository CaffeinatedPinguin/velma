import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { TaskListsScreen } from '../features/tasks'
import { RoutePath } from '../shared/routing/paths'
import { appLayoutRoute } from './app'

export interface ListsSearch {
  readonly new?: '1'
}

// "New list" in the navigation opens this page with the editor already open;
// the router owns that request, so no global state is needed (round 4).
function validateListsSearch(search: Record<string, unknown>): ListsSearch {
  return String(search.new) === '1' ? { new: '1' } : {}
}

function ListsRouteComponent(): ReactElement {
  const search = listsRoute.useSearch()
  const navigate = listsRoute.useNavigate()
  return (
    <TaskListsScreen
      newListFromSearch={search.new === '1'}
      onNewListClosed={() => {
        if (search.new === '1') {
          void navigate({ to: RoutePath.LISTS, search: {}, replace: true })
        }
      }}
    />
  )
}

export const listsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: RoutePath.LISTS,
  validateSearch: validateListsSearch,
  component: ListsRouteComponent,
})
