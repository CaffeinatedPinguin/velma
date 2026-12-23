import type {
  CreatePaymentOccurrenceRequest,
  CreatePaymentServiceOccurrenceRequest,
} from '../../../shared/api/generated/types'
import { AmountParseKind, parseAmountInput } from '../format/amountInput'
import { amountFormatError, currencyError, noteError, TITLE_MAX } from './formRules'

/** The currency a one-off payment starts with; a service payment starts with its service's. */
export const DEFAULT_CURRENCY = 'PLN'

/** One-off (no service) or an additional payment of a service. */
export const PaymentKind = { ONE_OFF: 'oneOff', SERVICE: 'service' } as const
export type PaymentKind = (typeof PaymentKind)[keyof typeof PaymentKind]

export interface PaymentDraft {
  readonly kind: PaymentKind
  /** The service of an additional payment chosen in the form; empty until chosen. */
  readonly serviceId: string
  /** The currency of that service; it fills the currency while the person has not typed one. */
  readonly serviceCurrency: string
  readonly currencyTyped: boolean
  readonly title: string
  readonly amount: string
  readonly currency: string
  readonly dueDate: string
  readonly methodId: string | null
  readonly note: string
  /** Tags of a one-off payment; an additional payment inherits those of its service. */
  readonly tagIds: readonly string[]
}

export type PaymentTextKey = Exclude<
  keyof PaymentDraft,
  'methodId' | 'tagIds' | 'kind' | 'currencyTyped'
>

export interface PaymentErrors {
  readonly title: string | null
  readonly amount: string | null
  readonly currency: string | null
  readonly note: string | null
  readonly service: string | null
}

export function initialPaymentDraft(
  defaultCurrency: string | null | undefined,
  fixedService: boolean,
): PaymentDraft {
  return {
    kind: fixedService ? PaymentKind.SERVICE : PaymentKind.ONE_OFF,
    serviceId: '',
    serviceCurrency: '',
    currencyTyped: false,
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
    draft.kind !== initial.kind ||
    draft.serviceId !== initial.serviceId ||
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

/** The currency while the person has not typed one: the service's, or the default for a one-off. */
function untypedCurrency(draft: PaymentDraft): string {
  return draft.kind === PaymentKind.SERVICE ? draft.serviceCurrency : DEFAULT_CURRENCY
}

/** Switching the kind keeps every common field; an untyped currency follows the kind. */
export function withKind(draft: PaymentDraft, kind: PaymentKind): PaymentDraft {
  const next = { ...draft, kind }

  return draft.currencyTyped ? next : { ...next, currency: untypedCurrency(next) }
}

/** Choosing a service takes its currency only when the person has not typed one. */
export function withService(
  draft: PaymentDraft,
  serviceId: string,
  currency: string | null | undefined,
): PaymentDraft {
  const next = { ...draft, serviceId, serviceCurrency: currency ?? '' }

  return draft.currencyTyped ? next : { ...next, currency: untypedCurrency(next) }
}

function serviceRule(draft: PaymentDraft, fixedService: boolean): string | null {
  const missing = draft.kind === PaymentKind.SERVICE && !fixedService && draft.serviceId === ''

  return missing ? 'required' : null
}

/** An additional payment has a currency to fall back on: the one of its service. */
export function validatePayment(draft: PaymentDraft, fixedService: boolean): PaymentErrors {
  return {
    title: titleRule(draft.title),
    amount: amountFormatError(draft.amount),
    currency: currencyRule(draft, draft.kind === PaymentKind.SERVICE),
    note: noteError(draft.note),
    service: serviceRule(draft, fixedService),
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
