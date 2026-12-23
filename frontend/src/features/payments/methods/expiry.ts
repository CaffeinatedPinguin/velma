import { PaymentMethodType } from '../../../shared/api/generated/enums'
import type { PaymentMethodResponse } from '../../../shared/api/generated/types'
import { dayjs } from '../../../shared/date/dayjs'
import { RowMarkTone } from '../../../shared/ui'
import { daysUntil } from '../format/days'

/** A card expiring within this many calendar months is red; within the next ones orange. */
const RED_WITHIN_MONTHS = 1
const ORANGE_WITHIN_MONTHS = 3
const DATE_FORMAT = 'YYYY-MM-DD'

/** `date` plus whole calendar months; a day that the target month lacks becomes its last day. */
export function addMonths(date: string, months: number): string {
  return dayjs.utc(date).add(months, 'month').format(DATE_FORMAT)
}

export interface ExpiryWarning {
  /** Red (DANGER) or orange (WARNING); the row bar and the text share it. */
  readonly tone: RowMarkTone
  /** Whole days to the last valid day; negative when the card is expired. */
  readonly days: number
}

type WarnableMethod = Pick<PaymentMethodResponse, 'type' | 'singleUse' | 'retired' | 'expiresOn'>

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

  const days = daysUntil(expiresOn, today)

  if (expiresOn <= addMonths(today, RED_WITHIN_MONTHS)) {
    return { tone: RowMarkTone.DANGER, days }
  }

  if (expiresOn <= addMonths(today, ORANGE_WITHIN_MONTHS)) {
    return { tone: RowMarkTone.WARNING, days }
  }

  return null
}
