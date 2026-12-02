import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { ProfileScreen } from '../features/profile'
import { RoutePath } from '../shared/routing/paths'
import { rootRoute } from './__root'
import { requireSession } from './guards'

function ProfilePage(): ReactElement {
  return <ProfileScreen />
}

// Temporary route: in stage 1e the profile sections move into the settings
// skeleton, so this standalone path is the only thing that will disappear.
export const profileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: RoutePath.PROFILE,
  beforeLoad: requireSession,
  component: ProfilePage,
})
