import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { TaskListsScreen } from '../features/tasks'
import { RoutePath } from '../shared/routing/paths'
import { appLayoutRoute } from './app'
import { listsSearchSchema } from './search'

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
  validateSearch: (search: Record<string, unknown>) => listsSearchSchema.parse(search),
  component: ListsRouteComponent,
})
