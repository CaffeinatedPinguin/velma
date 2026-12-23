import { describe, expect, it } from 'vitest'
import { addMonths, monthName, monthOfDate, monthRange, monthShort, monthTitle } from './months'

describe('months', () => {
  it('moves across a year in both directions', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2027-01', -1)).toBe('2026-12')
    expect(addMonths('2026-12', -6)).toBe('2026-06')
    expect(addMonths('2027-01', 6)).toBe('2027-07')
    expect(addMonths('2027-01', -13)).toBe('2025-12')
  })

  it('takes the month of a date', () => {
    expect(monthOfDate('2026-12-23')).toBe('2026-12')
  })

  it('names a month in the language of the screen', () => {
    expect(monthTitle('2027-01', 'pl')).toBe('Styczeń 2027')
    expect(monthTitle('2027-01', 'en')).toBe('January 2027')
    expect(monthName('2026-12', 'pl')).toBe('Grudzień')
    expect(monthShort('2026-07', 'pl')).toBe('Lip')
    expect(monthShort('2026-07', 'en')).toBe('Jul')
  })

  it('names a window, with both years when it crosses one', () => {
    expect(monthRange('2026-07', '2026-12', 'pl')).toBe('Lip – Gru 2026')
    expect(monthRange('2026-10', '2027-03', 'en')).toBe('Oct 2026 – Mar 2027')
  })
})
