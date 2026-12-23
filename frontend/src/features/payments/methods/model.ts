import { isEmail } from '@mantine/form'
import { PaymentMethodType, ReminderMode } from '../../../shared/api/generated/enums'
import type {
  PaymentMethodRequest,
  PaymentMethodResponse,
} from '../../../shared/api/generated/types'
import {
  PAYMENT_METHOD_REQUEST_BANK_NAME_MAX_LENGTH,
  PAYMENT_METHOD_REQUEST_NAME_MAX_LENGTH,
  PAYMENT_METHOD_REQUEST_PAYPAL_EMAIL_MAX_LENGTH,
} from '../../../shared/api/generated/limits'

export { PaymentMethodType, ReminderMode }

export const LAST_FOUR_LENGTH = 4
/** The days of a custom card-expiry reminder the person can type (the server accepts the same). */
export const REMINDER_DAYS_MIN = 0
export const REMINDER_DAYS_MAX = 365
/** Offered when the person switches a card to its own reminder; the same value as the setting. */
export const DEFAULT_CUSTOM_REMINDER_DAYS = '14'

const EXPIRY_YEAR_MIN = 2000
const EXPIRY_YEAR_MAX = 2999
const EXPIRY_MAX_LENGTH = 7
const MONTHS_IN_YEAR = 12
const EXPIRY_PATTERN = /^(\d{1,2})\/(\d{4})$/
const DAYS_PATTERN = /^\d{1,3}$/

/** The one open form: a new method or an existing one. */
export const MethodTargetKind = { NEW: 'new', EDIT: 'edit' } as const
export type MethodTarget =
  | { readonly kind: typeof MethodTargetKind.NEW }
  | { readonly kind: typeof MethodTargetKind.EDIT; readonly id: string }

export const MethodStatus = { ACTIVE: 'active', RETIRED: 'retired' } as const
export type MethodStatus = (typeof MethodStatus)[keyof typeof MethodStatus]

export interface MethodDraft {
  readonly type: PaymentMethodType
  readonly name: string
  readonly lastFour: string
  /** `MM/YYYY`, or empty for a card without an expiry. */
  readonly expiry: string
  readonly singleUse: boolean
  readonly bankName: string
  readonly paypalEmail: string
  readonly reminderMode: ReminderMode
  readonly reminderDays: string
}

export const EMPTY_METHOD_DRAFT: MethodDraft = {
  type: PaymentMethodType.CARD,
  name: '',
  lastFour: '',
  expiry: '',
  singleUse: false,
  bankName: '',
  paypalEmail: '',
  reminderMode: ReminderMode.INHERIT,
  reminderDays: '',
}

const MONTH_PAD = 2

/** `MM/YYYY` of a stored month and year, or empty when either is missing. */
export function expiryText(
  month: number | null | undefined,
  year: number | null | undefined,
): string {
  if (month === null || month === undefined || year === null || year === undefined) {
    return ''
  }

  return `${String(month).padStart(MONTH_PAD, '0')}/${String(year)}`
}

export function draftFromMethod(method: PaymentMethodResponse): MethodDraft {
  return {
    type: method.type,
    name: method.name,
    lastFour: method.lastFour ?? '',
    expiry: expiryText(method.expiryMonth, method.expiryYear),
    singleUse: method.singleUse,
    bankName: method.bankName ?? '',
    paypalEmail: method.paypalEmail ?? '',
    reminderMode: method.expiryReminderMode ?? ReminderMode.INHERIT,
    reminderDays:
      method.expiryReminderDays === null || method.expiryReminderDays === undefined
        ? ''
        : String(method.expiryReminderDays),
  }
}

export function isMethodDraftDirty(draft: MethodDraft, base: MethodDraft): boolean {
  return (Object.keys(draft) as (keyof MethodDraft)[]).some((key) => draft[key] !== base[key])
}

/** A card's own reminder applies to a card that is not single-use only. */
export function hasOwnReminder(draft: MethodDraft): boolean {
  return draft.type === PaymentMethodType.CARD && !draft.singleUse
}

/** Only digits, at most four: the person never types a full card number here. */
export function lastFourInput(value: string): string {
  return value.replace(/\D/g, '').slice(0, LAST_FOUR_LENGTH)
}

/** Digits and one slash, at most `MM/YYYY`. */
export function expiryInput(value: string): string {
  return value.replace(/[^\d/]/g, '').slice(0, EXPIRY_MAX_LENGTH)
}

export interface Expiry {
  readonly month: number
  readonly year: number
}

/** The month and year of `M/YYYY` or `MM/YYYY`; null when the text is no valid expiry. */
export function parseExpiry(text: string): Expiry | null {
  const match = EXPIRY_PATTERN.exec(text.trim())

  if (match === null) {
    return null
  }

  const month = Number(match[1])
  const year = Number(match[2])
  const valid =
    month >= 1 && month <= MONTHS_IN_YEAR && year >= EXPIRY_YEAR_MIN && year <= EXPIRY_YEAR_MAX

  return valid ? { month, year } : null
}

export const MethodFieldError = {
  NAME: 'name',
  LAST_FOUR: 'lastFour',
  EXPIRY: 'expiry',
  EMAIL: 'email',
  BANK_NAME: 'bankName',
  DAYS: 'days',
} as const
export type MethodFieldError = (typeof MethodFieldError)[keyof typeof MethodFieldError]

export interface MethodDraftErrors {
  readonly name: MethodFieldError | null
  readonly lastFour: MethodFieldError | null
  readonly expiry: MethodFieldError | null
  readonly paypalEmail: MethodFieldError | null
  readonly bankName: MethodFieldError | null
  readonly reminderDays: MethodFieldError | null
}

function nameError(draft: MethodDraft): MethodFieldError | null {
  const length = draft.name.trim().length

  return length < 1 || length > PAYMENT_METHOD_REQUEST_NAME_MAX_LENGTH
    ? MethodFieldError.NAME
    : null
}

function lastFourError(draft: MethodDraft): MethodFieldError | null {
  const applies = draft.type === PaymentMethodType.CARD && draft.lastFour !== ''

  return applies && draft.lastFour.length !== LAST_FOUR_LENGTH ? MethodFieldError.LAST_FOUR : null
}

function expiryError(draft: MethodDraft): MethodFieldError | null {
  const applies = draft.type === PaymentMethodType.CARD && draft.expiry.trim() !== ''

  return applies && parseExpiry(draft.expiry) === null ? MethodFieldError.EXPIRY : null
}

function emailError(draft: MethodDraft): MethodFieldError | null {
  const email = draft.paypalEmail.trim()

  if (draft.type !== PaymentMethodType.PAYPAL || email === '') {
    return null
  }

  const invalid =
    email.length > PAYMENT_METHOD_REQUEST_PAYPAL_EMAIL_MAX_LENGTH || isEmail('x')(email) !== null

  return invalid ? MethodFieldError.EMAIL : null
}

function bankNameError(draft: MethodDraft): MethodFieldError | null {
  const tooLong =
    draft.type === PaymentMethodType.BANK_ACCOUNT &&
    draft.bankName.trim().length > PAYMENT_METHOD_REQUEST_BANK_NAME_MAX_LENGTH

  return tooLong ? MethodFieldError.BANK_NAME : null
}

function reminderDaysError(draft: MethodDraft): MethodFieldError | null {
  if (!hasOwnReminder(draft) || draft.reminderMode !== ReminderMode.CUSTOM) {
    return null
  }

  const days = draft.reminderDays.trim()
  const valid =
    DAYS_PATTERN.test(days) &&
    Number(days) >= REMINDER_DAYS_MIN &&
    Number(days) <= REMINDER_DAYS_MAX

  return valid ? null : MethodFieldError.DAYS
}

export function validateMethodDraft(draft: MethodDraft): MethodDraftErrors {
  return {
    name: nameError(draft),
    lastFour: lastFourError(draft),
    expiry: expiryError(draft),
    paypalEmail: emailError(draft),
    bankName: bankNameError(draft),
    reminderDays: reminderDaysError(draft),
  }
}

export function isMethodDraftValid(errors: MethodDraftErrors): boolean {
  return Object.values(errors).every((error) => error === null)
}

function cardFields(draft: MethodDraft): Partial<PaymentMethodRequest> {
  const expiry = parseExpiry(draft.expiry)
  const own = hasOwnReminder(draft)

  return {
    singleUse: draft.singleUse,
    ...(draft.lastFour === '' ? {} : { lastFour: draft.lastFour }),
    ...(expiry === null ? {} : { expiryMonth: expiry.month, expiryYear: expiry.year }),
    ...(own ? { expiryReminderMode: draft.reminderMode } : {}),
    ...(own && draft.reminderMode === ReminderMode.CUSTOM
      ? { expiryReminderDays: Number(draft.reminderDays.trim()) }
      : {}),
  }
}

/** The request of a valid draft: only the fields of its kind are sent (the others answer 400). */
export function toMethodRequest(draft: MethodDraft): PaymentMethodRequest {
  const base = { type: draft.type, name: draft.name.trim() }

  switch (draft.type) {
    case PaymentMethodType.CARD:
      return { ...base, ...cardFields(draft) }
    case PaymentMethodType.BANK_ACCOUNT:
      return {
        ...base,
        ...(draft.bankName.trim() === '' ? {} : { bankName: draft.bankName.trim() }),
      }
    case PaymentMethodType.PAYPAL:
      return {
        ...base,
        ...(draft.paypalEmail.trim() === '' ? {} : { paypalEmail: draft.paypalEmail.trim() }),
      }
    case PaymentMethodType.CASH:
    case PaymentMethodType.OTHER:
      return base
  }
}
