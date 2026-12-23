import { TaskDueKind } from './dueModel'
import type { TaskDueValue, TaskScheduleFields } from './dueModel'
import { dateAndTime } from './dueDraft'

export {
  DEFAULT_START_TIME,
  DueError,
  EMPTY_DUE_DRAFT,
  LOCAL_TIME_FORMAT,
  TaskDueKind,
} from './dueModel'
export type { DueDraft, TaskDue, TaskDueValue, TaskScheduleFields } from './dueModel'
export {
  applyDatesToDraft,
  applyTimesToDraft,
  dateAndTime,
  dueDraftFromValue,
  dueValueFromDraft,
  exclusiveEnd,
  inclusiveLastDay,
  isDueDraftDirty,
  setAllDayInDraft,
  validateDueDraft,
} from './dueDraft'

/** The same value the due sheet edits, read from the stored task fields. */
export function dueValueFromTask(fields: TaskScheduleFields): TaskDueValue {
  if (fields.startAt !== null) {
    return fields.endAt === null
      ? { kind: TaskDueKind.POINT, startAt: fields.startAt }
      : { kind: TaskDueKind.TIME_RANGE, startAt: fields.startAt, endAt: fields.endAt }
  }

  if (fields.startDate !== null) {
    return fields.endDateExclusive === null || fields.endDateExclusive <= fields.startDate
      ? { kind: TaskDueKind.SINGLE_DAY, startDate: fields.startDate }
      : {
          kind: TaskDueKind.DAY_RANGE,
          startDate: fields.startDate,
          endDateExclusive: fields.endDateExclusive,
        }
  }

  return null
}

/** The four update-body fields of a due value, all present so the shape is explicit. */
export function dueScheduleFields(value: TaskDueValue): TaskScheduleFields {
  if (value === null) {
    return { startDate: null, endDateExclusive: null, startAt: null, endAt: null }
  }

  switch (value.kind) {
    case TaskDueKind.SINGLE_DAY:
      return { startDate: value.startDate, endDateExclusive: null, startAt: null, endAt: null }
    case TaskDueKind.DAY_RANGE:
      return {
        startDate: value.startDate,
        endDateExclusive: value.endDateExclusive,
        startAt: null,
        endAt: null,
      }
    case TaskDueKind.POINT:
      return { startDate: null, endDateExclusive: null, startAt: value.startAt, endAt: null }
    case TaskDueKind.TIME_RANGE:
      return {
        startDate: null,
        endDateExclusive: null,
        startAt: value.startAt,
        endAt: value.endAt,
      }
  }
}

/** The first calendar day a due value touches; the anchor of recurrence rules. */
export function dueStartDay(value: TaskDueValue): string | null {
  if (value === null) {
    return null
  }

  switch (value.kind) {
    case TaskDueKind.SINGLE_DAY:
    case TaskDueKind.DAY_RANGE:
      return value.startDate
    case TaskDueKind.POINT:
    case TaskDueKind.TIME_RANGE:
      return dateAndTime(value.startAt).date
  }
}

/** A multi-day or timed range cannot repeat and cannot carry a reminder. */
export function isRangeDue(value: TaskDueValue): boolean {
  return (
    value !== null &&
    (value.kind === TaskDueKind.DAY_RANGE || value.kind === TaskDueKind.TIME_RANGE)
  )
}
