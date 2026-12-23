import { describe, expect, it } from 'vitest'
import { formatMoney, sumByCurrency } from './money'

// Intl separates the number from the symbol with a no-break space.
const NBSP = /\s/g

function plain(text: string | null): string | null {
  return text === null ? null : text.replace(NBSP, ' ')
}

describe('formatMoney', () => {
  it('always shows the currency with the amount, in the language of the screen', () => {
    expect(plain(formatMoney('2450.00', 'PLN', 'pl'))).toBe('2 450,00 zł')
    expect(plain(formatMoney('9.99', 'EUR', 'pl'))).toBe('9,99 €')
    expect(plain(formatMoney('2450.5', 'PLN', 'en'))).toContain('2,450.50')
  })

  it('shows zero as zero and an unknown amount as nothing', () => {
    expect(plain(formatMoney('0.00', 'PLN', 'pl'))).toBe('0,00 zł')
    expect(plain(formatMoney(0, 'PLN', 'pl'))).toBe('0,00 zł')
    expect(formatMoney(null, 'PLN', 'pl')).toBeNull()
  })

  it('keeps an amount exact beyond what a float holds', () => {
    expect(plain(formatMoney('1234567890.99', 'PLN', 'pl'))).toBe('1 234 567 890,99 zł')
  })

  it('falls back to the code for a currency Intl does not know', () => {
    expect(formatMoney('1.00', 'not-a-code', 'pl')).toBe('1.00 not-a-code')
  })
})

describe('sumByCurrency', () => {
  it('sums each currency on its own without rounding errors', () => {
    const { totals } = sumByCurrency([
      { amount: '0.10', currency: 'PLN' },
      { amount: 0.2, currency: 'PLN' },
      { amount: '9.99', currency: 'EUR' },
    ])

    expect(totals).toEqual([
      { currency: 'PLN', amount: '0.30', incomplete: false, unknownCount: 0 },
      { currency: 'EUR', amount: '9.99', incomplete: false, unknownCount: 0 },
    ])
  })

  it('marks a sum incomplete when an amount is unknown and never counts it as zero', () => {
    const { totals } = sumByCurrency([
      { amount: '100.00', currency: 'PLN' },
      { amount: null, currency: 'PLN' },
      { amount: null, currency: 'EUR' },
    ])

    expect(totals).toEqual([
      { currency: 'PLN', amount: '100.00', incomplete: true, unknownCount: 1 },
      { currency: 'EUR', amount: '0.00', incomplete: true, unknownCount: 1 },
    ])
  })

  it('counts unknown amounts without a currency apart', () => {
    expect(sumByCurrency([{ amount: null, currency: null }]).unattributedUnknown).toBe(1)
    expect(sumByCurrency([]).totals).toEqual([])
  })
})
