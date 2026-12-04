import type { QueryClient } from '@tanstack/react-query'
import type { RouterHistory } from '@tanstack/react-router'
import { RoutePath } from '../shared/routing/paths'
import { sanitizeInternalRedirect } from '../shared/routing/sanitizeInternalRedirect'
import { createQueryClient } from './queryClient'
import { createAppRouter } from './router'
import type { AppRouter } from './router'

export interface App {
  readonly queryClient: QueryClient
  readonly router: AppRouter
}

function navigateToLogin(router: AppRouter): void {
  if (router.state.location.pathname === RoutePath.LOGIN) {
    return
  }
  void router.navigate({
    to: RoutePath.LOGIN,
    search: {
      redirectTo: sanitizeInternalRedirect(router.state.location.href),
      expired: '1',
    },
  })
}

// The router and the query client point at each other: the client reports an
// expired session, the router owns the login route. The holder breaks that
// cycle without a module-level singleton.
export function createApp(history?: RouterHistory): App {
  const holder: { router?: AppRouter } = {}
  const queryClient = createQueryClient(() => {
    const router = holder.router
    if (router !== undefined) {
      navigateToLogin(router)
    }
  })
  const router = createAppRouter(queryClient, history)
  holder.router = router
  return { queryClient, router }
}
