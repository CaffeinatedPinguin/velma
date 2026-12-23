import { describe, expect, it } from 'vitest'
import { RowMarkTone } from '../../../shared/ui'
import { addMonths, expiryWarning } from './expiry'

type Probe = Parameters<typeof expiryWarning>[0]

function card(expiresOn: string | null, overrides: Partial<Probe> = {}): Probe {
  return { type: 'CARD', singleUse: false, retired: false, expiresOn, ...overrides }
}

describe('addMonths', () => {
  it('moves by calendar months and keeps the day when the month has it', () => {
    expect(addMonths('2026-12-23', 1)).toBe('2027-01-23')
    expect(addMonths('2026-12-23', 3)).toBe('2027-03-23')
    expect(addMonths('2026-01-15', 12)).toBe('2027-01-15')
  })

  it('uses the last day of a shorter month', () => {
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28')
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29')
    expect(addMonths('2026-11-30', 3)).toBe('2027-02-28')
  })
})

describe('expiryWarning', () => {
  const today = '2026-12-23'

  it('is red for an expired card, with a negative day count', () => {
    expect(expiryWarning(card('2026-11-30'), today)).toEqual({
      tone: RowMarkTone.DANGER,
      days: -23,
    })
  })

  it('is red on the last valid day and for the days until the same date next month', () => {
    expect(expiryWarning(card('2026-12-23'), today)).toEqual({ tone: RowMarkTone.DANGER, days: 0 })
    expect(expiryWarning(card('2027-01-23'), today)?.tone).toBe(RowMarkTone.DANGER)
  })

  it('turns orange the day after the one-month limit and stays orange to the three-month limit', () => {
    expect(expiryWarning(card('2027-01-24'), today)?.tone).toBe(RowMarkTone.WARNING)
    expect(expiryWarning(card('2027-03-23'), today)?.tone).toBe(RowMarkTone.WARNING)
    expect(expiryWarning(card('2027-03-24'), today)).toBeNull()
  })

  it('counts calendar months, not thirty days, around a short month', () => {
    // 31 Jan plus one month is 28 Feb: a card ending 28 Feb is still red, 1 Mar is orange.
    expect(expiryWarning(card('2027-02-28'), '2027-01-31')?.tone).toBe(RowMarkTone.DANGER)
    expect(expiryWarning(card('2027-03-01'), '2027-01-31')?.tone).toBe(RowMarkTone.WARNING)
    // The same dates counted by days would be 28 and 29 days: both "within a month".
  })

  it('crosses the year boundary and leap days', () => {
    expect(expiryWarning(card('2028-02-29'), '2028-01-31')?.tone).toBe(RowMarkTone.DANGER)
    expect(expiryWarning(card('2028-03-01'), '2028-01-31')?.tone).toBe(RowMarkTone.WARNING)
    expect(expiryWarning(card('2027-03-31'), '2026-12-31')?.tone).toBe(RowMarkTone.WARNING)
    expect(expiryWarning(card('2027-04-01'), '2026-12-31')).toBeNull()
  })
})

describe('expiryWarning, the kinds that never warn', () => {
  const today = '2026-12-23'

  it('never warns for a single-use card, a retired card, a non-card or a card without expiry', () => {
    expect(expiryWarning(card('2026-11-30', { singleUse: true }), today)).toBeNull()
    expect(expiryWarning(card('2026-11-30', { retired: true }), today)).toBeNull()
    expect(expiryWarning(card('2026-11-30', { type: 'BANK_ACCOUNT' }), today)).toBeNull()
    expect(expiryWarning(card(null), today)).toBeNull()
  })
})
