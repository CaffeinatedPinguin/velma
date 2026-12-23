import type { CorrectPaymentOccurrenceRequest } from '../../../shared/api/generated/types'
import { AmountParseKind, parseAmountInput } from '../format/amountInput'
import { amountFormatError, currencyError, noteError } from './formRules'
import { isSet } from './util'
import { amountToInput } from './moments'
import { PaymentStatus } from '../../../shared/api/generated/enums'
import type { PaymentOccurrence } from './state'

export interface CorrectDraft {
  readonly amount: string
  readonly currency: string
  /** `YYYY-MM-DD`; empty clears the due date. */
  readonly dueDate: string
  readonly note: string
}

export type CorrectTextKey = keyof CorrectDraft

export interface CorrectErrors {
  readonly amount: string | null
  readonly currency: string | null
  readonly note: string | null
}

export function initialCorrectDraft(occurrence: PaymentOccurrence, language: string): CorrectDraft {
  return {
    amount: isSet(occurrence.amount) ? amountToInput(occurrence.amount, language) : '',
    currency: occurrence.currency ?? '',
    dueDate: occurrence.dueDate ?? '',
    note: occurrence.note ?? '',
  }
}

export function isCorrectDraftDirty(draft: CorrectDraft, initial: CorrectDraft): boolean {
  return (
    draft.amount !== initial.amount ||
    draft.currency !== initial.currency ||
    draft.dueDate !== initial.dueDate ||
    draft.note !== initial.note
  )
}

export function validateCorrection(
  draft: CorrectDraft,
  occurrence: PaymentOccurrence,
): CorrectErrors {
  const missing = occurrence.status === PaymentStatus.PAID_MANUAL && draft.amount.trim() === ''

  return {
    amount: missing ? 'required' : amountFormatError(draft.amount),
    currency: currencyError(draft.currency),
    note: noteError(draft.note),
  }
}

export function isCorrectionValid(errors: CorrectErrors): boolean {
  return Object.values(errors).every((error) => error === null)
}

/** Every field is replaced: an empty amount is unknown, an empty date waits for an invoice. */
export function toCorrectRequest(draft: CorrectDraft): CorrectPaymentOccurrenceRequest {
  const parsed = parseAmountInput(draft.amount)

  return {
    amount: parsed.kind === AmountParseKind.VALID ? Number(parsed.value) : null,
    ...(draft.currency === '' ? {} : { currency: draft.currency }),
    dueDate: draft.dueDate === '' ? null : draft.dueDate,
    note: draft.note.trim(),
  }
}
