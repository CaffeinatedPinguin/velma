import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useMe } from '../features/auth'
import { OccurrenceScreen, PaymentsRoutePath } from '../features/payments'
import { appLayoutRoute } from './app'

function PaymentsOccurrenceEditPage(): ReactElement | null {
  const me = useMe()
  const { occurrenceId } = paymentsOccurrenceEditRoute.useParams()
  if (me.data === undefined) {
    return null
  }
  return <OccurrenceScreen occurrenceId={occurrenceId} timeZone={me.data.timeZone} editing />
}

export const paymentsOccurrenceEditRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.OCCURRENCE_EDIT,
  component: PaymentsOccurrenceEditPage,
})
