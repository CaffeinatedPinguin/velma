import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useMe } from '../features/auth'
import { OccurrenceScreen, PaymentsRoutePath } from '../features/payments'
import { appLayoutRoute } from './app'

function PaymentsOccurrencePage(): ReactElement | null {
  const me = useMe()
  const { occurrenceId } = paymentsOccurrenceRoute.useParams()
  if (me.data === undefined) {
    return null
  }
  return (
    <OccurrenceScreen occurrenceId={occurrenceId} timeZone={me.data.timeZone} editing={false} />
  )
}

export const paymentsOccurrenceRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.OCCURRENCE,
  component: PaymentsOccurrencePage,
})
