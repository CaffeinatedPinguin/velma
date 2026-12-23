import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useMe } from '../features/auth'
import { PaymentsRoutePath, StatisticsScreen } from '../features/payments'
import { appLayoutRoute } from './app'
import { paymentsStatisticsSearchSchema } from './search'

function PaymentsStatisticsPage(): ReactElement | null {
  const me = useMe()
  const search = paymentsStatisticsRoute.useSearch()

  if (me.data === undefined) {
    return null
  }

  return <StatisticsScreen timeZone={me.data.timeZone} search={search} />
}

export const paymentsStatisticsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.STATISTICS,
  validateSearch: (search: Record<string, unknown>) => paymentsStatisticsSearchSchema.parse(search),
  component: PaymentsStatisticsPage,
})
