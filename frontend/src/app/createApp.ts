import type { QueryClient } from '@tanstack/react-query'
import type { RouterHistory } from '@tanstack/react-router'
import { RoutePath } from '../shared/routing/paths'
import { expiredLoginSearch } from '../shared/routing/sessionNavigation'
import { followPrivateSession } from './privateSessionCache'
import { createQueryClient, SessionEndReason } from './queryClient'
import { createAppRouter } from './router'
import type { AppRouter } from './router'

export interface App {
  readonly queryClient: QueryClient
  readonly router: AppRouter
}

function navigateToLogin(router: AppRouter): void {
  const { pathname } = router.state.location

  if (pathname === RoutePath.LOGIN || pathname === RoutePath.LOGGED_OUT) {
    return
  }

  void router.navigate({
    to: RoutePath.LOGIN,
    search: expiredLoginSearch(router.state.location.href),
  })
}

// The router and the query client point at each other: the client reports an
// ended session, the router owns the login route. The holder breaks that cycle
// without a module-level singleton.
export function createApp(history?: RouterHistory): App {
  const holder: { router?: AppRouter } = {}
  const queryClient = createQueryClient((reason) => {
    // The answers of a replaced person must not reach the next one; an expired
    // session ends at the login screen, which drops the cache on the next sign-in.
    if (reason === SessionEndReason.REPLACED) {
      queryClient.clear()
    }

    const router = holder.router

    if (router !== undefined) {
      navigateToLogin(router)
    }
  })

  followPrivateSession(queryClient)
  const router = createAppRouter(queryClient, history)

  holder.router = router

  return { queryClient, router }
}
