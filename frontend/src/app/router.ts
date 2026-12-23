import { createRouter } from '@tanstack/react-router'
import type { RouterHistory } from '@tanstack/react-router'
import type { QueryClient } from '@tanstack/react-query'
import { rootRoute } from '../routes/__root'
import { RouteError, RouteNotFound, RoutePending } from './routeStates'
import { appLayoutRoute } from '../routes/app'
import { homeRoute } from '../routes/home'
import { paymentsMonthRoute } from '../routes/payments'
import { paymentsServicesRoute } from '../routes/payments-services'
import { paymentsServiceNewRoute } from '../routes/payments-service-new'
import { paymentsServiceDetailRoute } from '../routes/payments-service-detail'
import { paymentsServiceEditRoute } from '../routes/payments-service-edit'
import { paymentsMethodsRoute } from '../routes/payments-methods'
import { paymentsStatisticsRoute } from '../routes/payments-statistics'
import { paymentsSettleRoute } from '../routes/payments-settle'
import { paymentsOccurrenceRoute } from '../routes/payments-occurrence'
import { paymentsOccurrenceEditRoute } from '../routes/payments-occurrence-edit'
import { loggedOutRoute } from '../routes/logged-out'
import { listDetailRoute } from '../routes/list-detail'
import { loginRoute } from '../routes/login'
import { listsInboxRoute } from '../routes/lists-inbox'
import { listsRoute } from '../routes/lists'
import { noteListDetailRoute } from '../routes/note-list-detail'
import { noteListsRoute } from '../routes/note-lists'
import { notesInboxRoute } from '../routes/notes-inbox'
import { notesRoute } from '../routes/notes'
import { searchPageRoute } from '../routes/search-page'
import { settingsRoute } from '../routes/settings'
import { tagsRoute } from '../routes/tags'
import { taskDetailRoute } from '../routes/task-detail'
import { todayRoute } from '../routes/today'
import { changePasswordRoute } from '../routes/change-password'
import { upcomingRoute } from '../routes/upcoming'

const routeTree = rootRoute.addChildren([
  appLayoutRoute.addChildren([
    homeRoute,
    todayRoute,
    taskDetailRoute,
    upcomingRoute,
    tagsRoute,
    settingsRoute,
    listsRoute,
    listsInboxRoute,
    listDetailRoute,
    notesRoute,
    notesInboxRoute,
    noteListsRoute,
    noteListDetailRoute,
    searchPageRoute,
    paymentsMonthRoute,
    paymentsServicesRoute,
    paymentsServiceNewRoute,
    paymentsServiceDetailRoute,
    paymentsServiceEditRoute,
    paymentsMethodsRoute,
    paymentsStatisticsRoute,
    paymentsSettleRoute,
    paymentsOccurrenceRoute,
    paymentsOccurrenceEditRoute,
  ]),
  loginRoute,
  loggedOutRoute,
  changePasswordRoute,
])

/** A fast load shows no skeleton at all; a slow one shows it after this delay. */
const ROUTE_PENDING_DELAY_MS = 200

const createRouterForTree = createRouter<typeof routeTree>

export type AppRouter = ReturnType<typeof createRouterForTree>

export function createAppRouter(queryClient: QueryClient, history?: RouterHistory): AppRouter {
  return createRouterForTree({
    routeTree,
    context: { queryClient },
    defaultPendingComponent: RoutePending,
    defaultErrorComponent: RouteError,
    defaultNotFoundComponent: RouteNotFound,
    defaultPendingMs: ROUTE_PENDING_DELAY_MS,
    defaultPendingMinMs: 0,
    ...(history === undefined ? {} : { history }),
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: AppRouter
  }
}
