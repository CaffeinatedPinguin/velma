import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useMe } from '../features/auth'
import { ListViewMode, TaskListView, useListViewMode } from '../features/tasks'
import { RoutePath } from '../shared/routing/paths'
import { appLayoutRoute } from './app'
import { requireTaskList } from './guards'
import { listDetailSearchSchema } from './search'

export const listDetailRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: RoutePath.LIST_DETAIL,
  beforeLoad: requireTaskList,
  validateSearch: (search: Record<string, unknown>) => listDetailSearchSchema.parse(search),
  component: ListDetailPage,
})

// The layout guard has already loaded `me`; its zone is the source of the
// business day the rows and the cards use. The address names the current view;
// without it the list falls back to the view this browser remembered for it,
// and the Inbox has no switch at all.
function resolveView(value: string | undefined, fallback: ListViewMode): ListViewMode {
  if (value === ListViewMode.KANBAN) {
    return ListViewMode.KANBAN
  }

  if (value === ListViewMode.LIST) {
    return ListViewMode.LIST
  }

  return fallback
}

function ListDetailPage(): ReactElement | null {
  const { listId } = listDetailRoute.useParams()
  const search = listDetailRoute.useSearch()
  const navigate = listDetailRoute.useNavigate()
  const me = useMe()
  const preference = useListViewMode(listId)

  if (me.data === undefined) {
    return null
  }

  return (
    <TaskListView
      listId={listId}
      timeZone={me.data.timeZone}
      view={resolveView(search.view, preference.mode)}
      onViewChange={(next) => {
        preference.setMode(next)
        void navigate({
          to: RoutePath.LIST_DETAIL,
          params: { listId },
          search: next === ListViewMode.KANBAN ? { view: 'kanban' } : {},
          replace: true,
        })
      }}
    />
  )
}
