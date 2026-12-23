import { operationPath, serverClient } from '../../../../shared/api'
import type { PaymentStatisticsResponse } from '../../../../shared/api/generated/types'
import { filterQuery } from '../../components/paymentFilters'
import type { PaymentFilterValue } from '../../components/paymentFilters'

export interface StatisticsRequest {
  /** The first of the six months, `YYYY-MM`; absent means the window that ends with this month. */
  readonly from: string | undefined
  readonly filters: PaymentFilterValue
}

export async function getStatistics(
  request: StatisticsRequest,
): Promise<PaymentStatisticsResponse> {
  const response = await serverClient.get<PaymentStatisticsResponse>(
    operationPath('getPaymentStatistics', {}),
    {
      params: {
        ...(request.from === undefined ? {} : { from: request.from }),
        ...filterQuery(request.filters),
      },
      paramsSerializer: { indexes: null },
    },
  )

  return response.data
}
