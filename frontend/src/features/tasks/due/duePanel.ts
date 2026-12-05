import { DueError, LOCAL_TIME_FORMAT } from './dueSchedule'
import type { DueDraft } from './dueSchedule'

const EMPTY_TIME = ''

/** Both nested panels choose either one value or a range. */
export const PanelMode = {
  SINGLE: 'single',
  RANGE: 'range',
} as const

export type PanelMode = (typeof PanelMode)[keyof typeof PanelMode]

/** The date panel's unsaved selection; the end is the inclusive day the UI shows. */
export interface DatePanelDraft {
  readonly mode: PanelMode
  readonly startDate: string | null
  readonly endDate: string | null
}

/** The time panel's unsaved selection, with the panel mode kept apart from the times. */
export interface TimePanelDraft {
  readonly mode: PanelMode
  readonly startTime: string | null
  readonly endTime: string | null
}

interface DatePanelSelection {
  readonly startDate: string
  readonly endDate: string | null
}

interface TimePanelSelection {
  readonly startTime: string
  readonly endTime: string | null
}

/** One {start, end} pair per panel: switching the mode keeps both values. */
export function datePanelDraft(draft: DueDraft): DatePanelDraft {
  const ranged = draft.endDate !== null && draft.endDate !== draft.startDate
  return {
    mode: ranged ? PanelMode.RANGE : PanelMode.SINGLE,
    startDate: draft.startDate,
    endDate: draft.endDate,
  }
}

export function changeDatePanelMode(draft: DatePanelDraft, mode: PanelMode): DatePanelDraft {
  return { ...draft, mode }
}

/** A single-day choice invalidates an older range end; the start stays for the range mode. */
export function selectDatePanelDay(draft: DatePanelDraft, day: string | null): DatePanelDraft {
  return { ...draft, mode: PanelMode.SINGLE, startDate: day, endDate: null }
}

export function selectDatePanelRange(
  draft: DatePanelDraft,
  [startDate, endDate]: readonly [string | null, string | null],
): DatePanelDraft {
  return { ...draft, mode: PanelMode.RANGE, startDate, endDate }
}

export function resolveDatePanel(draft: DatePanelDraft): DatePanelSelection | DueError {
  if (draft.mode === PanelMode.SINGLE) {
    return draft.startDate === null
      ? DueError.START_REQUIRED
      : { startDate: draft.startDate, endDate: null }
  }
  if (draft.startDate === null || draft.endDate === null) {
    return DueError.RANGE_INCOMPLETE
  }
  if (draft.endDate < draft.startDate) {
    return DueError.END_BEFORE_START
  }
  return { startDate: draft.startDate, endDate: draft.endDate }
}

/**
 * A multi-day draft opens in range mode even when it has no times yet, so the
 * panel asks for the end time instead of silently narrowing the range.
 */
export function timePanelDraft(draft: DueDraft): TimePanelDraft {
  const multiDay = draft.endDate !== null && draft.endDate !== draft.startDate
  return {
    mode: draft.endTime !== null || multiDay ? PanelMode.RANGE : PanelMode.SINGLE,
    startTime: draft.startTime,
    endTime: draft.endTime,
  }
}

/** Switching to one hour keeps the end time, so switching back does not lose it. */
export function changeTimePanelMode(draft: TimePanelDraft, mode: PanelMode): TimePanelDraft {
  return { ...draft, mode }
}

function normalizeTime(value: string): string | null {
  return value === EMPTY_TIME ? null : value.slice(0, LOCAL_TIME_FORMAT.length)
}

export function setTimePanelStart(draft: TimePanelDraft, startTime: string): TimePanelDraft {
  return { ...draft, startTime: normalizeTime(startTime) }
}

export function setTimePanelEnd(draft: TimePanelDraft, endTime: string): TimePanelDraft {
  return { ...draft, endTime: normalizeTime(endTime) }
}

export function resolveTimePanel(
  draft: TimePanelDraft,
  sameDay: boolean,
): TimePanelSelection | DueError {
  if (draft.mode === PanelMode.SINGLE) {
    return draft.startTime === null
      ? DueError.START_REQUIRED
      : { startTime: draft.startTime, endTime: null }
  }
  if (draft.startTime === null || draft.endTime === null) {
    return DueError.RANGE_INCOMPLETE
  }
  if (sameDay && draft.endTime <= draft.startTime) {
    return DueError.END_BEFORE_START
  }
  return { startTime: draft.startTime, endTime: draft.endTime }
}
