import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useMe } from '../features/auth'
import { DashboardScreen, PaymentsRoutePath } from '../features/payments'
import { appLayoutRoute } from './app'
import { paymentsMonthSearchSchema } from './search'

function PaymentsMonthPage(): ReactElement | null {
  const me = useMe()
  const search = paymentsMonthRoute.useSearch()

  if (me.data === undefined) {
    return null
  }

  return <DashboardScreen timeZone={me.data.timeZone} search={search} />
}

export const paymentsMonthRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.MONTH,
  validateSearch: (search: Record<string, unknown>) => paymentsMonthSearchSchema.parse(search),
  component: PaymentsMonthPage,
})
