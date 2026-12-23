// The amount field of the payment forms: two decimals, a comma or a dot, an
// empty field is an unknown amount (never zero), and zero is a real amount.

export const AmountParseKind = {
  UNKNOWN: 'unknown',
  VALID: 'valid',
  INVALID: 'invalid',
} as const

export type AmountParseKind = (typeof AmountParseKind)[keyof typeof AmountParseKind]

export const AmountError = {
  FORMAT: 'format',
  DECIMALS: 'decimals',
  TOO_LARGE: 'tooLarge',
} as const

export type AmountError = (typeof AmountError)[keyof typeof AmountError]

export type AmountParse =
  | { readonly kind: typeof AmountParseKind.UNKNOWN }
  | { readonly kind: typeof AmountParseKind.VALID; readonly value: string; readonly minor: bigint }
  | { readonly kind: typeof AmountParseKind.INVALID; readonly error: AmountError }

/** DECIMAL(12,2): ten digits before the separator. */
export const AMOUNT_MAX_INTEGER_DIGITS = 10
export const AMOUNT_DECIMALS = 2
const ZERO = BigInt(0)
const MINOR_UNITS_PER_WHOLE = 100
const MINOR_PER_UNIT = BigInt(MINOR_UNITS_PER_WHOLE)
const DECIMAL_SEPARATOR = /[.,]/
const DIGITS_ONLY = /^\d*$/
const LEADING_ZEROS = /^0+(?=\d)/

/** Splits a minor-unit count into the canonical decimal text, `1234.50`. */
export function minorToDecimal(minor: bigint): string {
  const negative = minor < ZERO
  const absolute = negative ? -minor : minor
  const whole = absolute / MINOR_PER_UNIT
  const fraction = (absolute % MINOR_PER_UNIT).toString().padStart(AMOUNT_DECIMALS, '0')

  return `${negative ? '-' : ''}${whole.toString()}.${fraction}`
}

function invalid(error: AmountError): AmountParse {
  return { kind: AmountParseKind.INVALID, error }
}

interface AmountParts {
  readonly whole: string
  readonly fraction: string
}

/** The digits around the one separator, or the format error. */
function splitAmount(text: string): AmountParts | AmountError {
  const [whole = '', fraction = '', ...rest] = text.split(DECIMAL_SEPARATOR)
  const isNumber = DIGITS_ONLY.test(whole) && DIGITS_ONLY.test(fraction) && rest.length === 0

  return isNumber && whole + fraction !== '' ? { whole, fraction } : AmountError.FORMAT
}

function sizeError({ whole, fraction }: AmountParts): AmountError | null {
  if (fraction.length > AMOUNT_DECIMALS) {
    return AmountError.DECIMALS
  }

  return whole.replace(LEADING_ZEROS, '').length > AMOUNT_MAX_INTEGER_DIGITS
    ? AmountError.TOO_LARGE
    : null
}

/**
 * Reads what a person typed. Empty is an unknown amount; otherwise the value is
 * the canonical decimal text the API takes and the same amount in minor units.
 */
export function parseAmountInput(raw: string): AmountParse {
  const text = raw.trim()

  if (text === '') {
    return { kind: AmountParseKind.UNKNOWN }
  }

  const parts = splitAmount(text)

  if (typeof parts === 'string') {
    return invalid(parts)
  }

  const error = sizeError(parts)

  if (error !== null) {
    return invalid(error)
  }

  const digits = `${parts.whole === '' ? '0' : parts.whole}${parts.fraction.padEnd(AMOUNT_DECIMALS, '0')}`
  const minor = BigInt(digits)

  return { kind: AmountParseKind.VALID, value: minorToDecimal(minor), minor }
}

/** The error of a field, or null when it is valid or empty; for form validators. */
export function amountInputError(raw: string): AmountError | null {
  const parsed = parseAmountInput(raw)

  return parsed.kind === AmountParseKind.INVALID ? parsed.error : null
}
