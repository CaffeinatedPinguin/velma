import type { PaymentMonthResponse } from '../../../shared/api/generated/types'

/** Nothing at all yet: no service, no payment, no history. */
export function isFirstRun(data: PaymentMonthResponse, filtered: boolean): boolean {
  return (
    !filtered &&
    data.rows.length === 0 &&
    data.projections.length === 0 &&
    data.owed.queueCount === 0 &&
    data.owed.awaitingCount === 0 &&
    data.averageMonthlyCost.length === 0 &&
    data.history.every((entry) => entry.currencies.every((item) => !item.settled.hasData))
  )
}
