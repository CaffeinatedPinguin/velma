import { createRoute } from '@tanstack/react-router'
import { MethodsScreen, PaymentsRoutePath } from '../features/payments'
import { appLayoutRoute } from './app'

export const paymentsMethodsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.METHODS,
  component: MethodsScreen,
})
