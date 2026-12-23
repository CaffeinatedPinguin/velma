import type { TFunction } from 'i18next'

const MS_PER_DAY = 86_400_000
const DATE_PARTS = /^(\d{4})-(\d{2})-(\d{2})$/

function dayNumber(date: string): number {
  const match = DATE_PARTS.exec(date)

  if (match === null) {
    return Number.NaN
  }

  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / MS_PER_DAY
}

/**
 * Whole days from `today` to `date`, both `YYYY-MM-DD` calendar dates of the
 * person (take `today` from `useBusinessDate`): positive is ahead, negative late.
 */
export function daysUntil(date: string, today: string): number {
  return dayNumber(date) - dayNumber(today)
}

/** "za 3 dni", "dziś", "5 dni po terminie"; the plural form follows the language. */
export function formatDayCount(t: TFunction, days: number): string {
  if (days === 0) {
    return t('payments.shared.days.today')
  }

  if (days > 0) {
    return t('payments.shared.days.upcoming', { count: days })
  }

  return t('payments.shared.days.overdue', { count: -days })
}
