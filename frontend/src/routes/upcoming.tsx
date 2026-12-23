import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useMe } from '../features/auth'
import { UpcomingScreen } from '../features/tasks'
import { RoutePath } from '../shared/routing/paths'
import { appLayoutRoute } from './app'

// Same contract as Today: the business date comes from the person's zone.
function UpcomingRouteComponent(): ReactElement | null {
  const me = useMe()

  if (me.data === undefined) {
    return null
  }

  return <UpcomingScreen timeZone={me.data.timeZone} />
}

export const upcomingRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: RoutePath.UPCOMING,
  component: UpcomingRouteComponent,
})
