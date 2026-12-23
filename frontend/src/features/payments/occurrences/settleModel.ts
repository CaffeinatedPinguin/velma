import { AmountParseKind, parseAmountInput } from '../format/amountInput'
import { amountFormatError, currencyError, noteError } from './formRules'
import { paidAtOf } from './moments'
import { isSet } from './util'
import { amountToInput } from './moments'
import type { SettlePaymentOccurrenceRequest } from '../../../shared/api/generated/types'
import { PaymentStatus } from '../../../shared/api/generated/enums'
import type { PaymentOccurrence } from './state'

/** What a person changes while settling a payment; the date stays null until they pick one. */
export interface SettleDraft {
  readonly amount: string
  readonly currency: string
  readonly methodId: string | null
  /** Null: today, whatever "today" is when the form is sent. */
  readonly paidOn: string | null
  readonly note: string
}

/** The drafted fields typed as text. */
export type SettleTextKey = Exclude<keyof SettleDraft, 'methodId'>

export interface SettleErrors {
  readonly amount: string | null
  readonly currency: string | null
  readonly paidOn: string | null
  readonly note: string | null
}

export function initialSettleDraft(occurrence: PaymentOccurrence, language: string): SettleDraft {
  const suggested = occurrence.suggestedMethod

  return {
    amount: isSet(occurrence.amount) ? amountToInput(occurrence.amount, language) : '',
    currency: occurrence.currency ?? '',
    methodId: isSet(suggested) && !suggested.retired ? suggested.id : null,
    paidOn: null,
    note: occurrence.note ?? '',
  }
}

export function isSettleDraftDirty(draft: SettleDraft, initial: SettleDraft): boolean {
  return (
    draft.amount !== initial.amount ||
    draft.currency !== initial.currency ||
    draft.methodId !== initial.methodId ||
    draft.paidOn !== initial.paidOn ||
    draft.note !== initial.note
  )
}

function amountRule(amount: string): string | null {
  if (amount.trim() === '') {
    // A paid payment needs an amount; zero is an amount, empty is not.
    return 'required'
  }

  return amountFormatError(amount)
}

function dateRule(paidOn: string | null, today: string): string | null {
  if (paidOn === null) {
    return null
  }

  if (paidOn === '') {
    return 'required'
  }

  return paidOn > today ? 'future' : null
}

export function validateSettle(draft: SettleDraft, today: string): SettleErrors {
  return {
    amount: amountRule(draft.amount),
    currency: currencyError(draft.currency),
    paidOn: dateRule(draft.paidOn, today),
    note: noteError(draft.note),
  }
}

export function isSettleValid(errors: SettleErrors): boolean {
  return Object.values(errors).every((error) => error === null)
}

export interface SettleContext {
  readonly occurrence: PaymentOccurrence
  readonly today: string
  readonly timeZone: string
  readonly now?: number
}

/** The body of a paid settlement; the draft must be valid. */
export function toSettleRequest(
  draft: SettleDraft,
  context: SettleContext,
): SettlePaymentOccurrenceRequest {
  const parsed = parseAmountInput(draft.amount)
  const note = draft.note.trim()
  const hadNote = (context.occurrence.note ?? '') !== ''

  return {
    status: PaymentStatus.PAID_MANUAL,
    ...(parsed.kind === AmountParseKind.VALID ? { amount: Number(parsed.value) } : {}),
    ...(draft.currency === '' ? {} : { currency: draft.currency }),
    ...(draft.methodId === null ? {} : { methodId: draft.methodId }),
    ...(note === '' && !hadNote ? {} : { note }),
    paidAt: paidAtOf(draft.paidOn, context.today, context.timeZone, context.now),
  }
}

/** The body of skipping: the known amount stays, nothing else is sent. */
export const SKIP_REQUEST: SettlePaymentOccurrenceRequest = { status: PaymentStatus.SKIPPED }
