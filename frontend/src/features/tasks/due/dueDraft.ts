import { dayjs } from '../../../shared/date/dayjs'
import {
  LOCAL_TIME_FORMAT,
  DEFAULT_START_TIME,
  DueError,
  EMPTY_DUE_DRAFT,
  LOCAL_DATE_FORMAT,
  TaskDueKind,
} from './dueModel'
import type { DueDraft, TaskDueValue } from './dueModel'

const LOCAL_DATE_TIME_SEPARATOR = 'T'
const ONE_DAY = 1

/** Builds a local date-time string without a zone or an offset. */
function localDateTime(date: string, time: string): string {
  return `${date}${LOCAL_DATE_TIME_SEPARATOR}${time}`
}

/** Converts the inclusive last day the UI shows into the exclusive end the API stores. */
export function exclusiveEnd(lastInclusive: string): string {
  return dayjs(lastInclusive).add(ONE_DAY, 'day').format(LOCAL_DATE_FORMAT)
}

/** Converts the exclusive end from the API into the inclusive last day the UI shows. */
export function inclusiveLastDay(endDateExclusive: string): string {
  return dayjs(endDateExclusive).subtract(ONE_DAY, 'day').format(LOCAL_DATE_FORMAT)
}

export function dateAndTime(value: string): { readonly date: string; readonly time: string } {
  const [date = '', time = ''] = value.split(LOCAL_DATE_TIME_SEPARATOR)

  return { date, time: time.slice(0, LOCAL_TIME_FORMAT.length) }
}

export function dueDraftFromValue(value: TaskDueValue): DueDraft {
  if (value === null) {
    return EMPTY_DUE_DRAFT
  }

  switch (value.kind) {
    case TaskDueKind.SINGLE_DAY:
      return { ...EMPTY_DUE_DRAFT, startDate: value.startDate }
    case TaskDueKind.DAY_RANGE:
      return {
        ...EMPTY_DUE_DRAFT,
        startDate: value.startDate,
        endDate: inclusiveLastDay(value.endDateExclusive),
      }
    case TaskDueKind.POINT: {
      const start = dateAndTime(value.startAt)

      return { ...EMPTY_DUE_DRAFT, startDate: start.date, startTime: start.time }
    }

    case TaskDueKind.TIME_RANGE: {
      const start = dateAndTime(value.startAt)
      const end = dateAndTime(value.endAt)

      return {
        ...EMPTY_DUE_DRAFT,
        startDate: start.date,
        endDate: end.date,
        startTime: start.time,
        endTime: end.time,
      }
    }
  }
}

/**
 * Turns a valid draft into the value the caller stores. An invalid draft must be
 * rejected with `validateDueDraft` before this function is called.
 */
export function dueValueFromDraft(draft: DueDraft): TaskDueValue {
  if (draft.startDate === null) {
    return null
  }

  if (draft.startTime === null) {
    if (draft.endDate === null) {
      return { kind: TaskDueKind.SINGLE_DAY, startDate: draft.startDate }
    }

    return {
      kind: TaskDueKind.DAY_RANGE,
      startDate: draft.startDate,
      endDateExclusive: exclusiveEnd(draft.endDate),
    }
  }

  const startAt = localDateTime(draft.startDate, draft.startTime)

  if (draft.endTime === null) {
    return { kind: TaskDueKind.POINT, startAt }
  }

  return {
    kind: TaskDueKind.TIME_RANGE,
    startAt,
    endAt: localDateTime(draft.endDate ?? draft.startDate, draft.endTime),
  }
}

function missingStartError(draft: DueDraft): DueError | null {
  if (draft.startTime !== null || draft.endTime !== null) {
    return DueError.DATE_REQUIRED_FOR_TIME
  }

  return draft.endDate === null ? null : DueError.START_REQUIRED
}

function allDayError(draft: DueDraft, startDate: string): DueError | null {
  if (draft.endTime !== null) {
    return DueError.START_REQUIRED
  }

  return draft.endDate !== null && draft.endDate < startDate ? DueError.END_BEFORE_START : null
}

function timedError(draft: DueDraft, startDate: string, startTime: string): DueError | null {
  if (draft.endTime === null) {
    return draft.endDate !== null && draft.endDate !== startDate ? DueError.END_TIME_REQUIRED : null
  }

  const endAt = localDateTime(draft.endDate ?? startDate, draft.endTime)

  return endAt <= localDateTime(startDate, startTime) ? DueError.END_BEFORE_START : null
}

/** Returns the error the draft carries, or null when the value may be confirmed. */
export function validateDueDraft(draft: DueDraft): DueError | null {
  if (draft.startDate === null) {
    return missingStartError(draft)
  }

  return draft.startTime === null
    ? allDayError(draft, draft.startDate)
    : timedError(draft, draft.startDate, draft.startTime)
}

export function isDueDraftDirty(draft: DueDraft, value: TaskDueValue): boolean {
  const initial = dueDraftFromValue(value)

  return (
    draft.startDate !== initial.startDate ||
    draft.endDate !== initial.endDate ||
    draft.startTime !== initial.startTime ||
    draft.endTime !== initial.endTime
  )
}

export function applyDatesToDraft(
  draft: DueDraft,
  startDate: string,
  endDate: string | null,
): DueDraft {
  return { ...draft, startDate, endDate }
}

/** A time change never drops the range end; only a date choice can narrow the draft. */
export function applyTimesToDraft(
  draft: DueDraft,
  startTime: string | null,
  endTime: string | null,
): DueDraft {
  return { ...draft, startTime, endTime }
}

/**
 * Turning the switch off keeps a multi-day range and asks for the end time;
 * turning it on only drops the times.
 */
export function setAllDayInDraft(draft: DueDraft, allDay: boolean): DueDraft {
  if (allDay) {
    return { ...draft, startTime: null, endTime: null }
  }

  return { ...draft, startTime: draft.startTime ?? DEFAULT_START_TIME }
}
