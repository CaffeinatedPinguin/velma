import { createRoute } from '@tanstack/react-router'
import { ServiceDetailScreen, PaymentsRoutePath } from '../features/payments'
import { appLayoutRoute } from './app'

export const paymentsServiceDetailRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.SERVICE_DETAIL,
  component: ServiceDetailScreen,
})
