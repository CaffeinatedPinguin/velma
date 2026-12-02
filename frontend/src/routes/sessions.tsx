import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useMe } from '../features/auth'
import { SessionsScreen } from '../features/sessions'
import { RoutePath } from '../shared/routing/paths'
import { rootRoute } from './__root'
import { requireSession } from './guards'

function SessionsPage(): ReactElement {
  // The guard cached `me` already; its time zone formats the session timestamps (ADR 0008).
  const timeZone = useMe().data?.timeZone
  return <SessionsScreen timeZone={timeZone} />
}

// Temporary route: in stage 1e the session list moves into the settings
// skeleton, so this standalone path is the only thing that will disappear.
export const sessionsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: RoutePath.SESSIONS,
  beforeLoad: requireSession,
  component: SessionsPage,
})
