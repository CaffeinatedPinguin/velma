import { PaymentMethodType } from '../../../shared/api/generated/enums'
import type { PaymentMethodResponse } from '../../../shared/api/generated/types'
import { RowMarkTone } from '../../../shared/ui'

const MONTHS_IN_YEAR = 12
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const YEAR_DIGITS = 4
const PART_DIGITS = 2
/** A card expiring within this many calendar months is red; within the next ones orange. */
const RED_WITHIN_MONTHS = 1
const ORANGE_WITHIN_MONTHS = 3
const MS_PER_DAY = 86_400_000

function dayNumberParts(date: string): { year: number; month: number; day: number } | null {
  const match = DATE_PATTERN.exec(date)
  if (match === null) {
    return null
  }
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) }
}

/** `date` plus whole calendar months; a day that the target month lacks becomes its last day. */
export function addMonths(date: string, months: number): string {
  const parts = dayNumberParts(date)
  if (parts === null) {
    return date
  }
  const index = parts.year * MONTHS_IN_YEAR + (parts.month - 1) + months
  const year = Math.floor(index / MONTHS_IN_YEAR)
  const month = (index % MONTHS_IN_YEAR) + 1
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const day = Math.min(parts.day, lastDay)
  const pad = (value: number, width: number): string => String(value).padStart(width, '0')
  return `${pad(year, YEAR_DIGITS)}-${pad(month, PART_DIGITS)}-${pad(day, PART_DIGITS)}`
}

export interface ExpiryWarning {
  /** Red (DANGER) or orange (WARNING); the row bar and the text share it. */
  readonly tone: RowMarkTone
  /** Whole days to the last valid day; negative when the card is expired. */
  readonly days: number
}

type WarnableMethod = Pick<PaymentMethodResponse, 'type' | 'singleUse' | 'retired' | 'expiresOn'>

function dayCount(date: string): number {
  const parts = dayNumberParts(date)
  return parts === null ? Number.NaN : Date.UTC(parts.year, parts.month - 1, parts.day) / MS_PER_DAY
}

/**
 * The expiry warning of a card on `today` (the person's business date): red when
 * the card is expired or expires within one calendar month, orange within three
 * months, none otherwise; never for a single-use or a retired card. The limits
 * are calendar months, not 30-day counts.
 */
export function expiryWarning(method: WarnableMethod, today: string): ExpiryWarning | null {
  const expiresOn = method.expiresOn
  const applies =
    method.type === PaymentMethodType.CARD &&
    !method.singleUse &&
    !method.retired &&
    expiresOn !== null &&
    expiresOn !== undefined
  if (!applies) {
    return null
  }
  const days = dayCount(expiresOn) - dayCount(today)
  if (expiresOn <= addMonths(today, RED_WITHIN_MONTHS)) {
    return { tone: RowMarkTone.DANGER, days }
  }
  if (expiresOn <= addMonths(today, ORANGE_WITHIN_MONTHS)) {
    return { tone: RowMarkTone.WARNING, days }
  }
  return null
}
