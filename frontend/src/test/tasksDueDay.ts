import type { TaskResponse } from '../shared/api/generated/types'
import { dayjs } from '../shared/date/dayjs'

const DATE_FORMAT = 'YYYY-MM-DD'
const ONE_DAY = 1

function dateOf(value: string): string {
  const [date = ''] = value.split('T')

  return date
}

// The fake server derives the returned dueDay the same way the real one does:
// the last whole day of a range, the deadline moment of a timed schedule, and no
// day for a repeating series. Reads filter on that field only.
export function dueDayOf(value: TaskResponse): string | null {
  if (value.recurrence !== undefined && value.recurrence !== null) {
    return null
  }

  if (value.startDate !== undefined && value.startDate !== null) {
    return value.endDateExclusive !== undefined && value.endDateExclusive !== null
      ? dayjs(value.endDateExclusive).subtract(ONE_DAY, 'day').format(DATE_FORMAT)
      : value.startDate
  }

  if (value.startAt !== undefined && value.startAt !== null) {
    return dateOf(value.endAt ?? value.startAt)
  }

  return null
}
