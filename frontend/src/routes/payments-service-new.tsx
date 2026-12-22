import { createRoute } from '@tanstack/react-router'
import { ServicesScreen, PaymentsRoutePath } from '../features/payments'
import { appLayoutRoute } from './app'

export const paymentsServiceNewRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.SERVICE_NEW,
  component: ServicesScreen,
})
