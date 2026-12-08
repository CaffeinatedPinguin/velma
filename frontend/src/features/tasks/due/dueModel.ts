/** Local calendar date, no zone or offset. */
export const LOCAL_DATE_FORMAT = 'YYYY-MM-DD'
/** Local wall-clock time. */
export const LOCAL_TIME_FORMAT = 'HH:mm'

/** The time a newly timed draft starts with, so the sheet has a valid value. */
export const DEFAULT_START_TIME = '09:00'

/** The shapes the server accepts; exactly one of them or no due date at all. */
export const TaskDueKind = {
  SINGLE_DAY: 'singleDay',
  DAY_RANGE: 'dayRange',
  POINT: 'point',
  TIME_RANGE: 'timeRange',
} as const

export type TaskDueKind = (typeof TaskDueKind)[keyof typeof TaskDueKind]

interface SingleDayDue {
  readonly kind: typeof TaskDueKind.SINGLE_DAY
  readonly startDate: string
}

interface DayRangeDue {
  readonly kind: typeof TaskDueKind.DAY_RANGE
  readonly startDate: string
  /** The first day after the last day of the range (the API stores the exclusive end). */
  readonly endDateExclusive: string
}

interface PointDue {
  readonly kind: typeof TaskDueKind.POINT
  readonly startAt: string
}

interface TimeRangeDue {
  readonly kind: typeof TaskDueKind.TIME_RANGE
  readonly startAt: string
  readonly endAt: string
}

export type TaskDue = SingleDayDue | DayRangeDue | PointDue | TimeRangeDue
export type TaskDueValue = TaskDue | null

/** The editable form of the value: the range end is inclusive here (the UI shows it that way). */
export interface DueDraft {
  readonly startDate: string | null
  readonly endDate: string | null
  readonly startTime: string | null
  readonly endTime: string | null
}

export const EMPTY_DUE_DRAFT: DueDraft = {
  startDate: null,
  endDate: null,
  startTime: null,
  endTime: null,
}

export const DueError = {
  START_REQUIRED: 'startRequired',
  DATE_REQUIRED_FOR_TIME: 'dateRequiredForTime',
  END_BEFORE_START: 'endBeforeStart',
  END_TIME_REQUIRED: 'endTimeRequired',
  RANGE_INCOMPLETE: 'rangeIncomplete',
} as const

export type DueError = (typeof DueError)[keyof typeof DueError]

/** The four schedule fields of a task response and of an update body. */
export interface TaskScheduleFields {
  readonly startDate: string | null
  readonly endDateExclusive: string | null
  readonly startAt: string | null
  readonly endAt: string | null
}
