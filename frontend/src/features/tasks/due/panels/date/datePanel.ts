import type { DueDraft } from '../../dueSchedule'
import { DueError } from '../../dueSchedule'
import { PanelMode } from '../panelMode'

/** The date panel's unsaved selection; the end is the inclusive day the UI shows. */
export interface DatePanelDraft {
  readonly mode: PanelMode
  readonly startDate: string | null
  readonly endDate: string | null
}

interface DatePanelSelection {
  readonly startDate: string
  readonly endDate: string | null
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

/** An open panel's choice that the sheet draft has not applied yet. */
export function hasDatePanelChoice(draft: DatePanelDraft, due: DueDraft): boolean {
  return draft.startDate !== due.startDate || draft.endDate !== due.endDate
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
