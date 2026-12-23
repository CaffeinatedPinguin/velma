import type { TFunction } from 'i18next'
import { dayjs } from '../../../shared/date/dayjs'
import type { ServiceMethodBody, ServiceScheduleBody } from '../../../shared/api/generated/types'
import { daysUntil, formatDayCount } from '../format/days'
import { ScheduleUnit, ScheduleVariant } from './model'

const SHORT_DATE = 'D MMM'
const SHORT_DATE_WITH_YEAR = 'D MMM YYYY'

/** "10 sty", and the year too when it is not the year of `today`. */
export function shortDate(date: string, language: string, today: string): string {
  const parsed = dayjs(date).locale(language)
  const sameYear = parsed.year() === dayjs(today).year()
  return parsed.format(sameYear ? SHORT_DATE : SHORT_DATE_WITH_YEAR)
}

/** "co miesiąc", "co 2 miesiące": the plural form follows the language. */
export function rhythmText(t: TFunction, schedule: ServiceScheduleBody): string {
  return t(`payments.services.rhythm.${schedule.unit}`, { count: schedule.interval })
}

/** The rhythm with the day it counts from: "co miesiąc, 10. dnia", "co rok, od 3 lis". */
export function rhythmDetail(
  t: TFunction,
  schedule: ServiceScheduleBody,
  language: string,
  today: string,
): string {
  const base = rhythmText(t, schedule)
  if (schedule.unit === ScheduleUnit.MONTHS) {
    return t('payments.services.rhythm.onDay', { rhythm: base, day: dayjs(schedule.anchor).date() })
  }
  return t('payments.services.rhythm.from', {
    rhythm: base,
    date: shortDate(schedule.anchor, language, today),
  })
}

/** "za 5 dni · 10 sty", or "do faktury" for a rhythm that waits for an invoice. */
export function nextDueText(
  t: TFunction,
  next: { readonly date: string | null | undefined; readonly variant: ScheduleVariant },
  language: string,
  today: string,
): string | null {
  if (next.date !== null && next.date !== undefined) {
    const days = formatDayCount(t, daysUntil(next.date, today))
    return `${days} · ${shortDate(next.date, language, today)}`
  }
  return next.variant === ScheduleVariant.UNTIL_INVOICE ? t('payments.services.untilInvoice') : null
}

/** "Przelew" or "Karta ••4242". */
export function methodLabel(
  t: TFunction,
  method: Pick<ServiceMethodBody, 'name' | 'lastFour'>,
): string {
  return method.lastFour === null || method.lastFour === undefined
    ? method.name
    : `${method.name} ${t('payments.services.cardDigits', { lastFour: method.lastFour })}`
}
