import { amountInputError } from '../format/amountInput'

export const CURRENCY_PATTERN = /^[A-Z]{3}$/
export const CURRENCY_LENGTH = 3
export const NOTE_MAX = 1000
export const TITLE_MAX = 255

/** A currency as typed: capital letters only, at most three. */
export function currencyInput(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, CURRENCY_LENGTH)
}

export function currencyError(currency: string): string | null {
  return currency === '' || CURRENCY_PATTERN.test(currency) ? null : 'pattern'
}

export function noteError(note: string): string | null {
  return note.length > NOTE_MAX ? 'tooLong' : null
}

/** The rule key of a typed amount, or null; empty is allowed here (unknown amount). */
export function amountFormatError(amount: string): string | null {
  return amountInputError(amount)
}
