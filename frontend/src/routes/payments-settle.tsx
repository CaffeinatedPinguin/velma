import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useMe } from '../features/auth'
import { PaymentsRoutePath, SettleScreen } from '../features/payments'
import { appLayoutRoute } from './app'
import { paymentsOccurrenceSearchSchema } from './search'

function PaymentsSettlePage(): ReactElement | null {
  const me = useMe()
  const search = paymentsSettleRoute.useSearch()

  if (me.data === undefined) {
    return null
  }

  return <SettleScreen timeZone={me.data.timeZone} search={search} />
}

// The session carries the month view's month, scope and filters, like a payment on
// its own screen: the queue uses the filters and closing returns to the same view.
export const paymentsSettleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.SETTLE,
  validateSearch: (search: Record<string, unknown>) => paymentsOccurrenceSearchSchema.parse(search),
  component: PaymentsSettlePage,
})
