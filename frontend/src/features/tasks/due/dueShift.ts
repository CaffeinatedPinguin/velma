import type { TaskResponse, TaskUpdateRequest } from '../../../shared/api/generated/types'
import { dayjs } from '../../../shared/date/dayjs'

const LOCAL_DATE_FORMAT = 'YYYY-MM-DD'
const DATE_TIME_SEPARATOR = 'T'

/** The four schedule fields of the update body, all present so the shape is explicit. */
export interface ShiftedDue {
  readonly startDate: string | null
  readonly endDateExclusive: string | null
  readonly startAt: string | null
  readonly endAt: string | null
}

const NO_DUE: ShiftedDue = {
  startDate: null,
  endDateExclusive: null,
  startAt: null,
  endAt: null,
}

type TaskScheduleFields = Pick<TaskResponse, 'startDate' | 'endDateExclusive' | 'startAt' | 'endAt'>

function addDays(date: string, days: number): string {
  return dayjs(date).add(days, 'day').format(LOCAL_DATE_FORMAT)
}

function daysBetween(from: string, to: string): number {
  return dayjs(to).diff(dayjs(from), 'day')
}

function datePart(value: string): string {
  const [date = ''] = value.split(DATE_TIME_SEPARATOR)

  return date
}

function timePart(value: string): string {
  const [, time = ''] = value.split(DATE_TIME_SEPARATOR)

  return time
}

function at(date: string, time: string): string {
  return `${date}${DATE_TIME_SEPARATOR}${time}`
}

function shiftedAllDay(
  startDate: string,
  endDateExclusive: string | null,
  targetDate: string,
): ShiftedDue {
  if (endDateExclusive === null) {
    return { ...NO_DUE, startDate: targetDate }
  }

  return {
    ...NO_DUE,
    startDate: targetDate,
    endDateExclusive: addDays(targetDate, daysBetween(startDate, endDateExclusive)),
  }
}

function shiftedPoint(startAt: string, targetDate: string): ShiftedDue {
  return { ...NO_DUE, startAt: at(targetDate, timePart(startAt)) }
}

function shiftedTimedRange(startAt: string, endAt: string, targetDate: string): ShiftedDue {
  const span = daysBetween(datePart(startAt), datePart(endAt))

  return {
    ...NO_DUE,
    startAt: at(targetDate, timePart(startAt)),
    endAt: at(addDays(targetDate, span), timePart(endAt)),
  }
}

/**
 * Moves the due date to the target business day and keeps the shape: a whole
 * day becomes the target day, a point keeps its local time, a one-day range
 * becomes the target day and a multi-day range shifts both ends by the same
 * number of days (spec 3, "Przełóż na dziś").
 */
export function shiftDueToDate(task: TaskScheduleFields, targetDate: string): ShiftedDue {
  const startAt = task.startAt

  if (startAt !== undefined && startAt !== null) {
    const endAt = task.endAt

    return endAt === undefined || endAt === null
      ? shiftedPoint(startAt, targetDate)
      : shiftedTimedRange(startAt, endAt, targetDate)
  }

  const startDate = task.startDate

  if (startDate !== undefined && startDate !== null) {
    return shiftedAllDay(startDate, task.endDateExclusive ?? null, targetDate)
  }

  return NO_DUE
}

/**
 * Whether the move would change the schedule. A point later today is already
 * overdue but its deadline is the target day, so "Przełóż na dziś" must skip it
 * (spec 3, disjoint groups).
 */
export function dueDateWillChange(task: TaskResponse, targetDate: string): boolean {
  const shifted = shiftDueToDate(task, targetDate)

  return (
    (task.startDate ?? null) !== shifted.startDate ||
    (task.endDateExclusive ?? null) !== shifted.endDateExclusive ||
    (task.startAt ?? null) !== shifted.startAt ||
    (task.endAt ?? null) !== shifted.endAt
  )
}

/**
 * The full update body for moving a task to the target day: the schedule moves,
 * while the title, priority, list, column, tags, recurrence, zone and reminders
 * stay as they were (spec 3). A missing reminder list on PUT would clear them,
 * so the body repeats them.
 */
export function moveTaskToToday(task: TaskResponse, targetDate: string): TaskUpdateRequest {
  return {
    title: task.title,
    description: task.description ?? null,
    priority: task.priority,
    listId: task.listId ?? null,
    kanbanColumnId: task.kanbanColumnId ?? null,
    tagIds: [...task.tagIds],
    recurrence: task.recurrence ?? null,
    zone: task.zone ?? null,
    reminders: [...task.reminders],
    ...shiftDueToDate(task, targetDate),
  }
}
