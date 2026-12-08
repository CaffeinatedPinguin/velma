import { createRoute, redirect } from '@tanstack/react-router'
import { RoutePath } from '../shared/routing/paths'
import { appLayoutRoute } from './app'

// The application starts on Today; "/" itself has no screen.
export const homeRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: RoutePath.HOME,
  beforeLoad: () => {
    redirect({ throw: true, to: RoutePath.TODAY, replace: true })
  },
})
