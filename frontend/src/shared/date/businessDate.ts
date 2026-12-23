import { dayjs } from './dayjs'

const BUSINESS_DATE_FORMAT = 'YYYY-MM-DD'
const MIDNIGHT = '00:00:00'

// The refetch interval must be positive. One second is a defensive floor for
// the boundary itself: it never delays the date change by more than a second.
const MINIMUM_REFETCH_INTERVAL_MS = 1_000

// The business date is the calendar date of the person, not of the browser or
// of the server; the caller passes the effective IANA zone from the profile.
export function businessDateIn(timeZone: string, now: number = Date.now()): string {
  return dayjs(now).tz(timeZone).format(BUSINESS_DATE_FORMAT)
}

// Time until the first instant of the next calendar day in the zone. Midnight
// is built from a wall-clock string parsed in that zone (static dayjs.tz), not
// with startOf() on a zoned instance: startOf() re-parses the wall clock in the
// host zone, so a DST gap at midnight in the host shifts the result. Static
// dayjs.tz depends only on the target zone and returns the first existing
// instant when midnight falls into that zone's DST gap.
export function refetchIntervalForBusinessDate(timeZone: string, now = Date.now()): number {
  const nextDate = dayjs(now).tz(timeZone).add(1, 'day').format(BUSINESS_DATE_FORMAT)
  const nextMidnight = dayjs.tz(`${nextDate} ${MIDNIGHT}`, timeZone)

  return Math.max(nextMidnight.valueOf() - now, MINIMUM_REFETCH_INTERVAL_MS)
}
