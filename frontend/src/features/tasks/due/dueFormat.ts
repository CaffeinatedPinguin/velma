import { dayjs } from '../../../shared/date/dayjs'

const WEEKDAY_AND_DAY = 'ddd, D MMM'
const DAY_AND_MONTH = 'D MMM'
const DAY = 'D'
const FULL_DAY = 'dddd, D MMMM'
const RANGE_DASH = '–'
const LOCAL_DATE_FORMAT = 'YYYY-MM-DD'
const DATE_TIME_SEPARATOR = 'T'
const ONE_DAY = 1

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

/** A single day tile value from the mockup, for example "Śr, 9 gru". */
export function formatDueDate(date: string, locale: string): string {
  return capitalize(dayjs(date).locale(locale).format(WEEKDAY_AND_DAY))
}

/** A group heading, for example "Środa, 2 grudnia" ("Wednesday, 2 December"). */
export function formatDayHeading(date: string, locale: string): string {
  return capitalize(dayjs(date).locale(locale).format(FULL_DAY))
}

/** The API schedule fields the task row reads. */
export interface TaskDueFields {
  readonly startDate?: string | null
  readonly endDateExclusive?: string | null
  readonly startAt?: string | null
  readonly endAt?: string | null
  readonly overdue?: boolean
}

function datePart(value: string): string {
  const [date = ''] = value.split(DATE_TIME_SEPARATOR)
  return date
}

function timePart(value: string): string {
  const [, time = ''] = value.split(DATE_TIME_SEPARATOR)
  return time
}

/**
 * The day the list shows for a task: the last whole day of a range, the start
 * of a point and the end of a timed range (product-features.md, "Termin").
 */
export function taskDueDate(task: TaskDueFields): string | null {
  if (task.startDate !== undefined && task.startDate !== null) {
    if (task.endDateExclusive === undefined || task.endDateExclusive === null) {
      return task.startDate
    }
    return dayjs(task.endDateExclusive).subtract(ONE_DAY, 'day').format(LOCAL_DATE_FORMAT)
  }
  if (task.startAt !== undefined && task.startAt !== null) {
    const endAt = task.endAt
    return endAt !== undefined && endAt !== null ? datePart(endAt) : datePart(task.startAt)
  }
  return null
}

function pointMeta(task: TaskDueFields, today: string, locale: string): string | null {
  if (task.startAt === undefined || task.startAt === null) {
    return null
  }
  const date = datePart(task.startAt)
  const time = timePart(task.startAt)
  return date === today ? time : `${formatDueDate(date, locale)}, ${time}`
}

function timedRangeMeta(task: TaskDueFields, today: string, locale: string): string | null {
  if (
    task.startAt === undefined ||
    task.startAt === null ||
    task.endAt === undefined ||
    task.endAt === null
  ) {
    return null
  }
  const startDate = datePart(task.startAt)
  const endDate = datePart(task.endAt)
  const times = `${timePart(task.startAt)}${RANGE_DASH}${timePart(task.endAt)}`
  if (startDate === endDate) {
    return startDate === today ? times : `${formatDueDate(startDate, locale)}, ${times}`
  }
  return `${formatDueDate(startDate, locale)}, ${timePart(task.startAt)}${RANGE_DASH}${formatDueDate(endDate, locale)}, ${timePart(task.endAt)}`
}

function allDayMeta(
  task: TaskDueFields,
  today: string,
  locale: string,
  hideGroupDay: boolean,
): string | null {
  if (task.startDate === undefined || task.startDate === null) {
    return null
  }
  const lastDay = taskDueDate(task)
  if (lastDay === null) {
    return null
  }
  if (lastDay === task.startDate) {
    // On a screen with a day heading the heading already names this day; keep
    // the date only when it is not the group day (overdue) or when a range
    // spans several days. A screen without a heading keeps every date.
    return hideGroupDay && lastDay === today && task.overdue !== true
      ? null
      : formatDueDate(lastDay, locale)
  }
  return formatDueDateRange(task.startDate, lastDay, locale)
}

function dueMeta(
  task: TaskDueFields,
  today: string,
  locale: string,
  hideGroupDay: boolean,
): string | null {
  if (task.startAt !== undefined && task.startAt !== null) {
    return task.endAt === undefined || task.endAt === null
      ? pointMeta(task, today, locale)
      : timedRangeMeta(task, today, locale)
  }
  return allDayMeta(task, today, locale, hideGroupDay)
}

/** The compact due text of a task row under a day heading; null without a schedule. */
export function formatTaskDue(task: TaskDueFields, today: string, locale: string): string | null {
  return dueMeta(task, today, locale, true)
}

/**
 * The due text on a screen that has no day heading (a list): a whole-day
 * deadline of today must stay visible, because nothing else names the day.
 */
export function formatListTaskDue(
  task: TaskDueFields,
  today: string,
  locale: string,
): string | null {
  return dueMeta(task, today, locale, false)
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
