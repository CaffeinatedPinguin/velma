import { createRouter } from '@tanstack/react-router'
import type { RouterHistory } from '@tanstack/react-router'
import type { QueryClient } from '@tanstack/react-query'
import { rootRoute } from '../routes/__root'
import { appLayoutRoute } from '../routes/app'
import { homeRoute } from '../routes/home'
import { loggedOutRoute } from '../routes/logged-out'
import { loginRoute } from '../routes/login'
import { settingsRoute } from '../routes/settings'
import { tagsRoute } from '../routes/tags'

const routeTree = rootRoute.addChildren([
  appLayoutRoute.addChildren([homeRoute, tagsRoute, settingsRoute]),
  loginRoute,
  loggedOutRoute,
])

const createRouterForTree = createRouter<typeof routeTree>

export type AppRouter = ReturnType<typeof createRouterForTree>

export function createAppRouter(queryClient: QueryClient, history?: RouterHistory): AppRouter {
  return createRouterForTree({
    routeTree,
    context: { queryClient },
    ...(history === undefined ? {} : { history }),
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: AppRouter
  }
}
