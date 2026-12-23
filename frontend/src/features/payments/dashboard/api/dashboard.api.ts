import { operationPath, serverClient } from '../../../../shared/api'
import type { PaymentMonthResponse, PaymentMonthRowBody } from '../../../../shared/api/generated/types'
import { filterQuery } from '../../components/paymentFilters'
import type { PaymentFilterValue } from '../../components/paymentFilters'

/**
 * The month as the server sends it. `undated` holds the open one-off payments
 * that have no date, in the month of today only; older servers leave it out.
 */
export interface PaymentMonth extends PaymentMonthResponse {
  readonly undated?: readonly PaymentMonthRowBody[] | undefined
}

export interface DashboardRequest {
  /** The month, `YYYY-MM`; absent means the month of today. */
  readonly month: string | undefined
  readonly filters: PaymentFilterValue
}

export async function getDashboard(request: DashboardRequest): Promise<PaymentMonth> {
  const response = await serverClient.get<PaymentMonth>(operationPath('getPaymentDashboard', {}), {
    params: {
      ...(request.month === undefined ? {} : { month: request.month }),
      ...filterQuery(request.filters),
    },
    // The server reads a repeated parameter: tagId=a&tagId=b, not tagId[]=a.
    paramsSerializer: { indexes: null },
  })
  return response.data
}
