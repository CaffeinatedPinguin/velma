import { createRoute } from '@tanstack/react-router'
import { DashboardScreen, PaymentsRoutePath } from '../features/payments'
import { appLayoutRoute } from './app'

export const paymentsMonthRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.MONTH,
  component: DashboardScreen,
})
