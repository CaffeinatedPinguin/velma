import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useMe } from '../features/auth'
import { TaskListView } from '../features/tasks'
import { RoutePath } from '../shared/routing/paths'
import { appLayoutRoute } from './app'
import { requireTaskList } from './guards'

export const listDetailRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: RoutePath.LIST_DETAIL,
  beforeLoad: requireTaskList,
  component: ListDetailPage,
})

// The layout guard has already loaded `me`; its zone is the source of the
// business day the due texts of the rows use.
function ListDetailPage(): ReactElement | null {
  const { listId } = listDetailRoute.useParams()
  const me = useMe()
  if (me.data === undefined) {
    return null
  }
  return <TaskListView listId={listId} timeZone={me.data.timeZone} />
}
