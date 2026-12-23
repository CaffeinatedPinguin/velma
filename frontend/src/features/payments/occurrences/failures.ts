import { apiFieldErrors, isNotFoundException, toApiException } from '../../../shared/api'
import { ErrorCode } from '../../../shared/api/generated/enums'

/** What went wrong with a change of a payment, as far as the screen reacts differently. */
export const FailureKind = {
  /** 409: somebody (or velma) settled the payment first; reload it and send nothing again. */
  ALREADY_SETTLED: 'alreadySettled',
  /** 409: the single-use card was spent by another payment; the draft stays, pick another method. */
  SINGLE_USE_SPENT: 'singleUseSpent',
  /** 409: the payment changed while it was being settled; the draft stays, check and try again. */
  CHANGED: 'changed',
  /** 404: the payment is gone. */
  MISSING: 'missing',
  /** 400 with a field to point at. */
  FIELD: 'field',
  FAILED: 'failed',
} as const
export type FailureKind = (typeof FailureKind)[keyof typeof FailureKind]

/** The fields the payment forms know; the server names them by pointer or by code. */
export const FormField = {
  TITLE: 'title',
  AMOUNT: 'amount',
  CURRENCY: 'currency',
  DUE_DATE: 'dueDate',
  PAID_ON: 'paidOn',
  METHOD: 'method',
  NOTE: 'note',
  SERVICE: 'service',
} as const
export type FormField = (typeof FormField)[keyof typeof FormField]

export type ServerFieldErrors = Partial<Record<FormField, string>>

export interface Failure {
  readonly kind: FailureKind
  readonly code: ErrorCode
  readonly fields: ServerFieldErrors
}

const FIELD_OF_POINTER: Readonly<Record<string, FormField>> = {
  title: FormField.TITLE,
  amount: FormField.AMOUNT,
  currency: FormField.CURRENCY,
  dueDate: FormField.DUE_DATE,
  paidAt: FormField.PAID_ON,
  methodId: FormField.METHOD,
  note: FormField.NOTE,
}

const FIELD_OF_CODE: Readonly<Partial<Record<ErrorCode, FormField>>> = {
  [ErrorCode.OCCURRENCE_AMOUNT_REQUIRED]: FormField.AMOUNT,
  [ErrorCode.OCCURRENCE_AMOUNT_INVALID]: FormField.AMOUNT,
  [ErrorCode.OCCURRENCE_CURRENCY_REQUIRED]: FormField.CURRENCY,
  [ErrorCode.OCCURRENCE_MOMENT_OUT_OF_RANGE]: FormField.PAID_ON,
  [ErrorCode.PAYMENT_DATE_OUT_OF_RANGE]: FormField.DUE_DATE,
  [ErrorCode.OCCURRENCE_TITLE_INVALID]: FormField.TITLE,
  [ErrorCode.PAYMENT_METHOD_RETIRED]: FormField.METHOD,
  [ErrorCode.PAYMENT_SERVICE_NOT_FOUND]: FormField.SERVICE,
}

function fieldsOf(error: unknown, code: ErrorCode): ServerFieldErrors {
  const fields: Partial<Record<FormField, string>> = {}

  for (const [pointer, fieldCode] of Object.entries(apiFieldErrors(error))) {
    const field = FIELD_OF_POINTER[pointer]

    if (field !== undefined) {
      fields[field] = fieldCode
    }
  }

  const byCode = FIELD_OF_CODE[code]

  if (byCode !== undefined && fields[byCode] === undefined) {
    fields[byCode] = code
  }

  return fields
}

function kindOf(error: unknown, code: ErrorCode, fields: ServerFieldErrors): FailureKind {
  if (code === ErrorCode.OCCURRENCE_ALREADY_SETTLED) {
    return FailureKind.ALREADY_SETTLED
  }

  if (code === ErrorCode.PAYMENT_METHOD_SINGLE_USE_SPENT) {
    return FailureKind.SINGLE_USE_SPENT
  }

  if (code === ErrorCode.OCCURRENCE_CHANGED) {
    return FailureKind.CHANGED
  }

  if (isNotFoundException(error) && code === ErrorCode.OCCURRENCE_NOT_FOUND) {
    return FailureKind.MISSING
  }

  return Object.keys(fields).length > 0 ? FailureKind.FIELD : FailureKind.FAILED
}

/** Sorts a failed request for the form that sent it. */
export function failureOf(error: unknown): Failure {
  const code = toApiException(error).code
  const fields = fieldsOf(error, code)

  return { kind: kindOf(error, code, fields), code, fields }
}
