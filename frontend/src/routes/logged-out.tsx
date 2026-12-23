import { createRoute, useRouter } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { LoggedOutReason, LoggedOutView } from '../features/auth'
import { RoutePath } from '../shared/routing/paths'
import { rootRoute } from './__root'

function LoggedOutPage(): ReactElement {
  const router = useRouter()

  return (
    <LoggedOutView
      reason={LoggedOutReason.THIS_DEVICE}
      onLogin={() => {
        router.history.push(RoutePath.LOGIN)
      }}
    />
  )
}

export const loggedOutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: RoutePath.LOGGED_OUT,
  component: LoggedOutPage,
})
