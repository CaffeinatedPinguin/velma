import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useMe } from '../features/auth'
import { OccurrenceScreen, PaymentsRoutePath } from '../features/payments'
import { appLayoutRoute } from './app'
import { paymentsOccurrenceSearchSchema } from './search'

function PaymentsOccurrencePage(): ReactElement | null {
  const me = useMe()
  const { occurrenceId } = paymentsOccurrenceRoute.useParams()
  const search = paymentsOccurrenceRoute.useSearch()

  if (me.data === undefined) {
    return null
  }

  return (
    <OccurrenceScreen
      occurrenceId={occurrenceId}
      timeZone={me.data.timeZone}
      returnSearch={search}
      editing={false}
    />
  )
}

export const paymentsOccurrenceRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.OCCURRENCE,
  validateSearch: (search: Record<string, unknown>) => paymentsOccurrenceSearchSchema.parse(search),
  component: PaymentsOccurrencePage,
})
