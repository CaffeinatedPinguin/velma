import { dayjs } from '../../../shared/date/dayjs'

const WEEKDAY_AND_DAY = 'ddd, D MMM'
const DAY_AND_MONTH = 'D MMM'
const DAY = 'D'
const RANGE_DASH = '–'

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

/** A single day tile value from the mockup, for example "Śr, 9 gru". */
export function formatDueDate(date: string, locale: string): string {
  return capitalize(dayjs(date).locale(locale).format(WEEKDAY_AND_DAY))
}

/** A range tile value; one month is written once, for example "8–11 gru". */
export function formatDueDateRange(startDate: string, endDate: string, locale: string): string {
  const start = dayjs(startDate).locale(locale)
  const end = dayjs(endDate).locale(locale)
  if (start.isSame(end, 'month') && start.isSame(end, 'year')) {
    return `${start.format(DAY)}${RANGE_DASH}${end.format(DAY_AND_MONTH)}`
  }
  return `${start.format(DAY_AND_MONTH)}${RANGE_DASH}${end.format(DAY_AND_MONTH)}`
}
