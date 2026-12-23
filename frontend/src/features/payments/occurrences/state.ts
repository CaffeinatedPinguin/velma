import type { PaymentOccurrenceResponse } from '../../../shared/api/generated/types'

/**
 * The stored state of a payment occurrence. The generated client types the
 * `status` field with the enum of the task occurrences (two server enums share
 * one schema name), so this module owns the payment states and `toOccurrence`
 * checks the text of the response against them.
 */
export const OccurrenceState = {
  EXPECTED: 'EXPECTED',
  AWAITING_INVOICE: 'AWAITING_INVOICE',
  PAID_MANUAL: 'PAID_MANUAL',
  AUTO_SETTLED: 'AUTO_SETTLED',
  SKIPPED: 'SKIPPED',
} as const

export type OccurrenceState = (typeof OccurrenceState)[keyof typeof OccurrenceState]

/** The two states a person can settle an open payment into. */
export const SettleTarget = {
  PAID_MANUAL: 'PAID_MANUAL',
  SKIPPED: 'SKIPPED',
} as const

export type SettleTarget = (typeof SettleTarget)[keyof typeof SettleTarget]

export type PaymentOccurrence = Omit<PaymentOccurrenceResponse, 'status'> & {
  readonly status: OccurrenceState
}

const STATES: readonly string[] = Object.values(OccurrenceState)

function isOccurrenceState(value: string): value is OccurrenceState {
  return STATES.includes(value)
}

/** The occurrence with its state checked; an unknown state is a contract error. */
export function toOccurrence(response: PaymentOccurrenceResponse): PaymentOccurrence {
  const status: string = response.status
  if (!isOccurrenceState(status)) {
    throw new Error(`Unknown payment state ${status}`)
  }
  return { ...response, status }
}

/** Waiting for a payment: it can be settled, skipped and corrected. */
export function isOpen(occurrence: Pick<PaymentOccurrence, 'status'>): boolean {
  return (
    occurrence.status === OccurrenceState.EXPECTED ||
    occurrence.status === OccurrenceState.AWAITING_INVOICE
  )
}

/** Paid by hand, paid by velma or skipped: it can be reopened. */
export function isClosed(occurrence: Pick<PaymentOccurrence, 'status'>): boolean {
  return !isOpen(occurrence)
}

export function isPaid(occurrence: Pick<PaymentOccurrence, 'status'>): boolean {
  return (
    occurrence.status === OccurrenceState.PAID_MANUAL ||
    occurrence.status === OccurrenceState.AUTO_SETTLED
  )
}
