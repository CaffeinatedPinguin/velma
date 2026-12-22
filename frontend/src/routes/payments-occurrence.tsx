import { createRoute } from '@tanstack/react-router'
import { OccurrenceScreen, PaymentsRoutePath } from '../features/payments'
import { appLayoutRoute } from './app'

export const paymentsOccurrenceRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.OCCURRENCE,
  component: OccurrenceScreen,
})
