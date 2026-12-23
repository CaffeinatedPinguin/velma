import { dayjs } from '../../../shared/date/dayjs'

/** The hour a chosen payment day is stamped with: midday keeps the day in every zone shift. */
const PAID_HOUR = '12:00'
const MONEY_DECIMALS = 2

/** `2450` as typed text: two decimals and the decimal sign of the language. */
export function amountToInput(amount: number, language: string): string {
  const text = amount.toFixed(MONEY_DECIMALS)

  return language.startsWith('pl') ? text.replace('.', ',') : text
}

function calendarDate(day: string): Date {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number)

  return new Date(Date.UTC(year, month - 1, date))
}

/** A calendar day `YYYY-MM-DD` as "5 sty 2027". */
export function formatDay(day: string, language: string): string {
  return new Intl.DateTimeFormat(language, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(calendarDate(day))
}

/** An instant as the calendar day of the person's zone: "5 sty 2027". */
export function formatInstantDay(instant: string, timeZone: string, language: string): string {
  return new Intl.DateTimeFormat(language, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone,
  }).format(new Date(instant))
}

/** An instant in the person's zone with the time: "5 sty 2027, 14:30". */
export function formatInstant(instant: string, timeZone: string, language: string): string {
  return new Intl.DateTimeFormat(language, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(new Date(instant))
}

/**
 * The moment of payment to send. Today (or no choice) is the real moment; another
 * day is built from that calendar day in the person's zone, so the day shown back
 * in that zone is the day that was chosen.
 */
export function paidAtOf(
  paidOn: string | null,
  today: string,
  timeZone: string,
  now: number = Date.now(),
): string {
  if (paidOn === null || paidOn === today) {
    return new Date(now).toISOString()
  }

  return dayjs.tz(`${paidOn} ${PAID_HOUR}`, timeZone).toISOString()
}
