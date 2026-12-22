import { createRoute } from '@tanstack/react-router'
import { StatisticsScreen, PaymentsRoutePath } from '../features/payments'
import { appLayoutRoute } from './app'

export const paymentsStatisticsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.STATISTICS,
  component: StatisticsScreen,
})
