import { useQuery } from '@tanstack/react-query'
import type { UseQueryResult } from '@tanstack/react-query'
import { paymentsQueryKey } from '../../methods/api/methods.queries'
import { getDashboard } from './dashboard.api'
import type { DashboardRequest } from './dashboard.api'
import type { PaymentMonthResponse } from '../../../../shared/api/generated/types'

/** The prefix of the month views. */
export const dashboardQueryKey = [...paymentsQueryKey, 'dashboard'] as const

/**
 * The month of the person. `today` is part of the key: when the day changes the
 * server's "today" (overdue, days left, the current month) changes with it, so
 * the view asks again.
 */
export function usePaymentDashboard(
  request: DashboardRequest,
  today: string,
): UseQueryResult<PaymentMonthResponse> {
  return useQuery({
    queryKey: [...dashboardQueryKey, today, request.month ?? null, request.filters],
    queryFn: () => getDashboard(request),
  })
}
