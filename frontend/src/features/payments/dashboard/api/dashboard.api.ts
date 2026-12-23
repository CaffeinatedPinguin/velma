import { operationPath, serverClient } from '../../../../shared/api'
import type { PaymentMonthResponse } from '../../../../shared/api/generated/types'
import { filterQuery } from '../../components/paymentFilters'
import type { PaymentFilterValue } from '../../components/paymentFilters'

export interface DashboardRequest {
  /** The month, `YYYY-MM`; absent means the month of today. */
  readonly month: string | undefined
  readonly filters: PaymentFilterValue
}

export async function getDashboard(request: DashboardRequest): Promise<PaymentMonthResponse> {
  const response = await serverClient.get<PaymentMonthResponse>(
    operationPath('getPaymentDashboard', {}),
    {
      params: {
        ...(request.month === undefined ? {} : { month: request.month }),
        ...filterQuery(request.filters),
      },
      // The server reads a repeated parameter: tagId=a&tagId=b, not tagId[]=a.
      paramsSerializer: { indexes: null },
    },
  )

  return response.data
}
