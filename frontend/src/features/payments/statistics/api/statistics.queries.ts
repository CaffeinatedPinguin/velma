import { useQuery } from '@tanstack/react-query'
import type { UseQueryResult } from '@tanstack/react-query'
import type { PaymentStatisticsResponse } from '../../../../shared/api/generated/types'
import { paymentsQueryKey } from '../../methods/api/methods.queries'
import { getStatistics } from './statistics.api'
import type { StatisticsRequest } from './statistics.api'

/** The prefix of the statistics windows. */
export const statisticsQueryKey = [...paymentsQueryKey, 'statistics'] as const

/** The six months; `today` is part of the key, so a new day asks again. */
export function usePaymentStatistics(
  request: StatisticsRequest,
  today: string,
): UseQueryResult<PaymentStatisticsResponse> {
  return useQuery({
    queryKey: [...statisticsQueryKey, today, request.from ?? null, request.filters],
    queryFn: () => getStatistics(request),
  })
}
