import { describe, expect, it } from 'vitest'
import { DEFAULT_LANGUAGE, Language } from '../../../shared/i18n'
import i18n from '../../../app/i18n'
import { daysUntil, formatDayCount } from './days'

describe('daysUntil', () => {
  it('counts calendar days, also across a month, a year and a daylight saving change', () => {
    expect(daysUntil('2027-01-10', '2027-01-05')).toBe(5)
    expect(daysUntil('2027-01-02', '2026-12-31')).toBe(2)
    expect(daysUntil('2026-12-28', '2027-01-05')).toBe(-8)
    expect(daysUntil('2027-03-29', '2027-03-27')).toBe(2)
    expect(daysUntil('2027-01-05', '2027-01-05')).toBe(0)
  })
})

describe('formatDayCount in Polish', () => {
  it.each([
    [0, 'dziś'],
    [1, 'za 1 dzień'],
    [2, 'za 2 dni'],
    [5, 'za 5 dni'],
    [12, 'za 12 dni'],
    [22, 'za 22 dni'],
    [302, 'za 302 dni'],
    [-1, '1 dzień po terminie'],
    [-2, '2 dni po terminie'],
    [-5, '5 dni po terminie'],
    [-8, '8 dni po terminie'],
  ])('%i gives %s', async (days, text) => {
    await i18n.changeLanguage(DEFAULT_LANGUAGE)
    expect(formatDayCount(i18n.t, days)).toBe(text)
  })
})

describe('formatDayCount in English', () => {
  it('uses the English singular and plural', async () => {
    await i18n.changeLanguage(Language.EN)
    expect(formatDayCount(i18n.t, 1)).toBe('in 1 day')
    expect(formatDayCount(i18n.t, 3)).toBe('in 3 days')
    expect(formatDayCount(i18n.t, 0)).toBe('today')
    expect(formatDayCount(i18n.t, -2)).toBe('2 days overdue')
    await i18n.changeLanguage(DEFAULT_LANGUAGE)
  })
})
