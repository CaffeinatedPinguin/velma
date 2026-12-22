import { createRoute } from '@tanstack/react-router'
import { ServicesScreen, PaymentsRoutePath } from '../features/payments'
import { appLayoutRoute } from './app'

export const paymentsServicesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.SERVICES,
  component: ServicesScreen,
})
