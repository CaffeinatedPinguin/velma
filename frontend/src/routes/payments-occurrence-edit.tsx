import { createRoute } from '@tanstack/react-router'
import { OccurrenceScreen, PaymentsRoutePath } from '../features/payments'
import { appLayoutRoute } from './app'

export const paymentsOccurrenceEditRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.OCCURRENCE_EDIT,
  component: OccurrenceScreen,
})
