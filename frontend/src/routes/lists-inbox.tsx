import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useMe } from '../features/auth'
import { TaskInboxView } from '../features/tasks'
import { RoutePath } from '../shared/routing/paths'
import { appLayoutRoute } from './app'

// The virtual Inbox has no API row; its screen asks for tasks by the `inbox` flag.
function InboxPage(): ReactElement | null {
  const me = useMe()

  if (me.data === undefined) {
    return null
  }

  return <TaskInboxView timeZone={me.data.timeZone} />
}

export const listsInboxRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: RoutePath.LISTS_INBOX,
  component: InboxPage,
})
