import { PaymentStatus } from '../../../shared/api/generated/enums'
import type { PaymentOccurrenceResponse } from '../../../shared/api/generated/types'

export type PaymentOccurrence = PaymentOccurrenceResponse

/** The two states a person can settle an open payment into. */
export type SettleTarget = typeof PaymentStatus.PAID_MANUAL | typeof PaymentStatus.SKIPPED

/** Waiting for a payment: it can be settled, skipped and corrected. */
export function isOpen(occurrence: Pick<PaymentOccurrence, 'status'>): boolean {
  return (
    occurrence.status === PaymentStatus.EXPECTED ||
    occurrence.status === PaymentStatus.AWAITING_INVOICE
  )
}

/** Paid by hand, paid by velma or skipped: it can be reopened. */
export function isClosed(occurrence: Pick<PaymentOccurrence, 'status'>): boolean {
  return !isOpen(occurrence)
}

export function isPaid(occurrence: Pick<PaymentOccurrence, 'status'>): boolean {
  return (
    occurrence.status === PaymentStatus.PAID_MANUAL ||
    occurrence.status === PaymentStatus.AUTO_SETTLED
  )
}
