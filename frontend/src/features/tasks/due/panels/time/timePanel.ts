import { DueError, LOCAL_TIME_FORMAT } from '../../dueSchedule'
import type { DueDraft } from '../../dueSchedule'
import { PanelMode } from '../panelMode'

const EMPTY_TIME = ''

/** The time panel's unsaved selection, with the panel mode kept apart from the times. */
export interface TimePanelDraft {
  readonly mode: PanelMode
  readonly startTime: string | null
  readonly endTime: string | null
}

interface TimePanelSelection {
  readonly startTime: string
  readonly endTime: string | null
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

/** An open panel's choice that the sheet draft has not applied yet. */
export function hasTimePanelChoice(draft: TimePanelDraft, due: DueDraft): boolean {
  return draft.startTime !== due.startTime || draft.endTime !== due.endTime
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
