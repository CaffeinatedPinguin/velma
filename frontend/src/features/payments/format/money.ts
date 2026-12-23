import { AMOUNT_DECIMALS, minorToDecimal, parseAmountInput, AmountParseKind } from './amountInput'

/** An amount as the API sends it: a decimal text or a number; null when unknown. */
export type MoneyAmount = string | number | null

export interface MoneyItem {
  readonly amount: MoneyAmount
  readonly currency: string | null
}

export interface CurrencyTotal {
  readonly currency: string
  /** The canonical decimal text of the known amounts, `1234.50`. */
  readonly amount: string
  /** True when at least one amount of this currency is unknown; the sum is a floor. */
  readonly incomplete: boolean
  readonly unknownCount: number
}

export interface MoneyTotals {
  readonly totals: readonly CurrencyTotal[]
  /** Unknown amounts that name no currency, so no currency sum can be marked. */
  readonly unattributedUnknown: number
}

function toMinor(amount: MoneyAmount): bigint | null {
  if (amount === null) {
    return null
  }

  const text = typeof amount === 'number' ? amount.toFixed(AMOUNT_DECIMALS) : amount
  const parsed = parseAmountInput(text)

  return parsed.kind === AmountParseKind.VALID ? parsed.minor : null
}

/**
 * The amount with its currency in the language of the screen: `2 450,00 zł`.
 * Null when the amount is unknown: the caller shows its own text, never zero.
 * An unknown currency code is shown after the number instead of failing.
 */
export function formatMoney(amount: MoneyAmount, currency: string, locale: string): string | null {
  const minor = toMinor(amount)

  if (minor === null) {
    return null
  }

  const decimal = minorToDecimal(minor)

  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      useGrouping: 'always',
    }).format(decimal as unknown as number)
  } catch {
    return `${decimal} ${currency}`
  }
}

/** Sums known amounts per currency, in order of first appearance; currencies never mix. */
export function sumByCurrency(items: readonly MoneyItem[]): MoneyTotals {
  const sums = new Map<string, { minor: bigint; unknownCount: number }>()
  let unattributedUnknown = 0

  for (const item of items) {
    const minor = toMinor(item.amount)

    if (item.currency === null) {
      unattributedUnknown += minor === null ? 1 : 0
      continue
    }

    const entry = sums.get(item.currency) ?? { minor: 0n, unknownCount: 0 }

    if (minor === null) {
      entry.unknownCount += 1
    } else {
      entry.minor += minor
    }

    sums.set(item.currency, entry)
  }

  const totals = [...sums].map(([currency, entry]) => ({
    currency,
    amount: minorToDecimal(entry.minor),
    incomplete: entry.unknownCount > 0,
    unknownCount: entry.unknownCount,
  }))

  return { totals, unattributedUnknown }
}
