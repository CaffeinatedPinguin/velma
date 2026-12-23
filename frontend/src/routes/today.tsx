import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useMe } from '../features/auth'
import { TodayScreen } from '../features/tasks'
import { RoutePath } from '../shared/routing/paths'
import { appLayoutRoute } from './app'

// The layout guard has already loaded `me`; its effective zone is the only
// source of the business "today", so the screen waits for that value.
function TodayRouteComponent(): ReactElement | null {
  const me = useMe()

  if (me.data === undefined) {
    return null
  }

  return <TodayScreen timeZone={me.data.timeZone} />
}

export const todayRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: RoutePath.TODAY,
  component: TodayRouteComponent,
})
