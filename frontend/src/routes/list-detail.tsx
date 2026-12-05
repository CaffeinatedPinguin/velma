import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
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

function ListDetailPage(): ReactElement {
  const { listId } = listDetailRoute.useParams()
  return <TaskListView listId={listId} />
}
