import { createRoute } from '@tanstack/react-router'
import { SettleScreen, PaymentsRoutePath } from '../features/payments'
import { appLayoutRoute } from './app'

export const paymentsSettleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.SETTLE,
  component: SettleScreen,
})
