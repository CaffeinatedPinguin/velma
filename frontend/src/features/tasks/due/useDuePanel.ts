import { useReducer } from 'react'
import type { Dispatch } from 'react'
import {
  changeDatePanelMode,
  changeTimePanelMode,
  datePanelDraft,
  resolveDatePanel,
  resolveTimePanel,
  selectDatePanelDay,
  selectDatePanelRange,
  setTimePanelEnd,
  setTimePanelStart,
  timePanelDraft,
} from './duePanel'
import type { DatePanelDraft, PanelMode, TimePanelDraft } from './duePanel'
import type { DueDraft, DueError } from './dueSchedule'

export const PanelKind = {
  DATE: 'date',
  TIME: 'time',
} as const

export type PanelKind = (typeof PanelKind)[keyof typeof PanelKind]

interface PanelState {
  readonly open: PanelKind | null
  readonly date: DatePanelDraft
  readonly time: TimePanelDraft
  readonly dateError: DueError | null
  readonly timeError: DueError | null
}

type PanelAction =
  | {
      readonly type: 'open'
      readonly kind: PanelKind
      readonly date: DatePanelDraft
      readonly time: TimePanelDraft
    }
  | { readonly type: 'close' }
  | { readonly type: 'date'; readonly change: (draft: DatePanelDraft) => DatePanelDraft }
  | { readonly type: 'time'; readonly change: (draft: TimePanelDraft) => TimePanelDraft }
  | { readonly type: 'dateError'; readonly error: DueError }
  | { readonly type: 'timeError'; readonly error: DueError }

function initialState(draft: DueDraft): PanelState {
  return {
    open: null,
    date: datePanelDraft(draft),
    time: timePanelDraft(draft),
    dateError: null,
    timeError: null,
  }
}

function panelReducer(state: PanelState, action: PanelAction): PanelState {
  switch (action.type) {
    case 'open':
      return {
        ...state,
        open: action.kind,
        date: action.date,
        time: action.time,
        dateError: null,
        timeError: null,
      }
    case 'close':
      return { ...state, open: null, dateError: null, timeError: null }
    case 'date':
      return { ...state, date: action.change(state.date), dateError: null }
    case 'time':
      return { ...state, time: action.change(state.time), timeError: null }
    case 'dateError':
      return { ...state, dateError: action.error }
    case 'timeError':
      return { ...state, timeError: action.error }
  }
}

/** An open panel's choice that the sheet draft has not applied yet. */
function hasUnappliedChoice(state: PanelState, draft: DueDraft): boolean {
  switch (state.open) {
    case PanelKind.DATE:
      return state.date.startDate !== draft.startDate || state.date.endDate !== draft.endDate
    case PanelKind.TIME:
      return state.time.startTime !== draft.startTime || state.time.endTime !== draft.endTime
    case null:
      return false
  }
}

export interface DatePanelModel extends DatePanelDraft {
  readonly error: DueError | null
  readonly setMode: (mode: PanelMode) => void
  readonly setDay: (day: string | null) => void
  readonly setRange: (range: readonly [string | null, string | null]) => void
}

export interface TimePanelModel extends TimePanelDraft {
  readonly error: DueError | null
  readonly setMode: (mode: PanelMode) => void
  readonly setStartTime: (value: string) => void
  readonly setEndTime: (value: string) => void
}

export interface DuePanelModel {
  readonly open: PanelKind | null
  readonly dirty: boolean
  readonly date: DatePanelModel
  readonly time: TimePanelModel
  readonly openDate: () => void
  readonly openTime: () => void
  readonly close: () => void
  readonly applyDate: () => void
  readonly applyTime: () => void
}

function dateModel(state: PanelState, dispatch: Dispatch<PanelAction>): DatePanelModel {
  return {
    ...state.date,
    error: state.dateError,
    setMode: (mode) => {
      dispatch({ type: 'date', change: (draft) => changeDatePanelMode(draft, mode) })
    },
    setDay: (day) => {
      dispatch({ type: 'date', change: (draft) => selectDatePanelDay(draft, day) })
    },
    setRange: (range) => {
      dispatch({ type: 'date', change: (draft) => selectDatePanelRange(draft, range) })
    },
  }
}

function timeModel(state: PanelState, dispatch: Dispatch<PanelAction>): TimePanelModel {
  return {
    ...state.time,
    error: state.timeError,
    setMode: (mode) => {
      dispatch({ type: 'time', change: (draft) => changeTimePanelMode(draft, mode) })
    },
    setStartTime: (value) => {
      dispatch({ type: 'time', change: (draft) => setTimePanelStart(draft, value) })
    },
    setEndTime: (value) => {
      dispatch({ type: 'time', change: (draft) => setTimePanelEnd(draft, value) })
    },
  }
}

function applyDate(
  state: PanelState,
  applyDates: (startDate: string, endDate: string | null) => void,
  dispatch: Dispatch<PanelAction>,
): void {
  const selection = resolveDatePanel(state.date)
  if (typeof selection === 'string') {
    dispatch({ type: 'dateError', error: selection })
    return
  }
  applyDates(selection.startDate, selection.endDate)
  dispatch({ type: 'close' })
}

function applyTime(
  state: PanelState,
  draft: DueDraft,
  applyTimes: (startTime: string | null, endTime: string | null) => void,
  dispatch: Dispatch<PanelAction>,
): void {
  const sameDay = draft.endDate === null || draft.endDate === draft.startDate
  const selection = resolveTimePanel(state.time, sameDay)
  if (typeof selection === 'string') {
    dispatch({ type: 'timeError', error: selection })
    return
  }
  applyTimes(selection.startTime, selection.endTime)
  dispatch({ type: 'close' })
}

/**
 * The nested panel's owner sits above the desktop/phone switch, so an open
 * panel and its unsaved choice survive a viewport change (ADR 0008).
 */
export function useDuePanel(
  draft: DueDraft,
  applyDates: (startDate: string, endDate: string | null) => void,
  applyTimes: (startTime: string | null, endTime: string | null) => void,
): DuePanelModel {
  const [state, dispatch] = useReducer(panelReducer, draft, initialState)
  return {
    open: state.open,
    dirty: hasUnappliedChoice(state, draft),
    date: dateModel(state, dispatch),
    time: timeModel(state, dispatch),
    openDate: () => {
      dispatch({
        type: 'open',
        kind: PanelKind.DATE,
        date: datePanelDraft(draft),
        time: state.time,
      })
    },
    openTime: () => {
      dispatch({
        type: 'open',
        kind: PanelKind.TIME,
        date: state.date,
        time: timePanelDraft(draft),
      })
    },
    close: () => {
      dispatch({ type: 'close' })
    },
    applyDate: () => {
      applyDate(state, applyDates, dispatch)
    },
    applyTime: () => {
      applyTime(state, draft, applyTimes, dispatch)
    },
  }
}
