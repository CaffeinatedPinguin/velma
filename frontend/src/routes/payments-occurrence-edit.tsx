import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useMe } from '../features/auth'
import { OccurrenceScreen, PaymentsRoutePath } from '../features/payments'
import { appLayoutRoute } from './app'
import { paymentsOccurrenceSearchSchema } from './search'

function PaymentsOccurrenceEditPage(): ReactElement | null {
  const me = useMe()
  const { occurrenceId } = paymentsOccurrenceEditRoute.useParams()
  const search = paymentsOccurrenceEditRoute.useSearch()

  if (me.data === undefined) {
    return null
  }

  return (
    <OccurrenceScreen
      occurrenceId={occurrenceId}
      timeZone={me.data.timeZone}
      returnSearch={search}
      editing
    />
  )
}

export const paymentsOccurrenceEditRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.OCCURRENCE_EDIT,
  validateSearch: (search: Record<string, unknown>) => paymentsOccurrenceSearchSchema.parse(search),
  component: PaymentsOccurrenceEditPage,
})
