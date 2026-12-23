import type {
  CreatePaymentOccurrenceRequest,
  CreatePaymentServiceOccurrenceRequest,
} from '../../../shared/api/generated/types'
import { AmountParseKind, parseAmountInput } from '../format/amountInput'
import { amountFormatError, currencyError, noteError, TITLE_MAX } from './formRules'

/** The currency a one-off payment starts with; a service payment starts with its service's. */
export const DEFAULT_CURRENCY = 'PLN'

export interface PaymentDraft {
  readonly title: string
  readonly amount: string
  readonly currency: string
  readonly dueDate: string
  readonly methodId: string | null
  readonly note: string
  /** Tags of a one-off payment; an additional payment inherits those of its service. */
  readonly tagIds: readonly string[]
}

export type PaymentTextKey = Exclude<keyof PaymentDraft, 'methodId' | 'tagIds'>

export interface PaymentErrors {
  readonly title: string | null
  readonly amount: string | null
  readonly currency: string | null
  readonly note: string | null
}

export function initialPaymentDraft(defaultCurrency: string | null | undefined): PaymentDraft {
  return {
    title: '',
    amount: '',
    currency: defaultCurrency ?? '',
    dueDate: '',
    methodId: null,
    note: '',
    tagIds: [],
  }
}

export function isPaymentDraftDirty(draft: PaymentDraft, initial: PaymentDraft): boolean {
  return (
    draft.title !== initial.title ||
    draft.amount !== initial.amount ||
    draft.currency !== initial.currency ||
    draft.dueDate !== initial.dueDate ||
    draft.methodId !== initial.methodId ||
    draft.note !== initial.note ||
    draft.tagIds.join() !== initial.tagIds.join()
  )
}

function titleRule(title: string): string | null {
  const length = title.trim().length
  return length === 0 || length > TITLE_MAX ? 'invalid' : null
}

function currencyRule(draft: PaymentDraft, currencyKnown: boolean): string | null {
  const pattern = currencyError(draft.currency)
  if (pattern !== null) {
    return pattern
  }
  const hasAmount = draft.amount.trim() !== ''
  return hasAmount && draft.currency === '' && !currencyKnown ? 'required' : null
}

/** `currencyKnown`: the service of an additional payment has a currency to fall back on. */
export function validatePayment(draft: PaymentDraft, currencyKnown: boolean): PaymentErrors {
  return {
    title: titleRule(draft.title),
    amount: amountFormatError(draft.amount),
    currency: currencyRule(draft, currencyKnown),
    note: noteError(draft.note),
  }
}

export function isPaymentValid(errors: PaymentErrors): boolean {
  return Object.values(errors).every((error) => error === null)
}

function commonFields(draft: PaymentDraft): CreatePaymentServiceOccurrenceRequest {
  const parsed = parseAmountInput(draft.amount)
  const note = draft.note.trim()
  return {
    title: draft.title.trim(),
    amount: parsed.kind === AmountParseKind.VALID ? Number(parsed.value) : null,
    ...(draft.currency === '' ? {} : { currency: draft.currency }),
    ...(draft.dueDate === '' ? {} : { dueDate: draft.dueDate }),
    ...(draft.methodId === null ? {} : { methodId: draft.methodId }),
    ...(note === '' ? {} : { note }),
  }
}

export function toOneOffRequest(draft: PaymentDraft): CreatePaymentOccurrenceRequest {
  return { ...commonFields(draft), tagIds: [...draft.tagIds] }
}

export function toAdditionalRequest(draft: PaymentDraft): CreatePaymentServiceOccurrenceRequest {
  return commonFields(draft)
}
