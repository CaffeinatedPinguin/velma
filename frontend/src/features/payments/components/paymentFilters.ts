import type { SettleMode } from '../../../shared/api/generated/enums'

/** The tag, method and settlement chips above a payments list; an empty list means "no limit". */
export interface PaymentFilterValue {
  readonly tagIds: readonly string[]
  readonly methodIds: readonly string[]
  readonly settleModes: readonly SettleMode[]
}

export const NO_PAYMENT_FILTERS: PaymentFilterValue = { tagIds: [], methodIds: [], settleModes: [] }

export function hasPaymentFilters(filters: PaymentFilterValue): boolean {
  return filters.tagIds.length > 0 || filters.methodIds.length > 0 || filters.settleModes.length > 0
}

export interface ChoiceOption {
  readonly value: string
  readonly label: string
}
