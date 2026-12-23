import { describe, expect, it } from 'vitest'
import {
  changeDatePanelMode,
  datePanelDraft,
  resolveDatePanel,
  selectDatePanelDay,
  selectDatePanelRange,
} from './panels/date/datePanel'
import { PanelMode } from './panels/panelMode'
import {
  changeTimePanelMode,
  resolveTimePanel,
  setTimePanelEnd,
  setTimePanelStart,
  timePanelDraft,
} from './panels/time/timePanel'
import { DueError, EMPTY_DUE_DRAFT } from './dueSchedule'
import type { DueDraft } from './dueSchedule'

function draft(overrides: Partial<DueDraft>): DueDraft {
  return { ...EMPTY_DUE_DRAFT, ...overrides }
}

const RANGE = draft({ startDate: '2026-12-08', endDate: '2026-12-11' })
const TIMED_RANGE = draft({
  startDate: '2026-12-08',
  endDate: '2026-12-11',
  startTime: '09:00',
  endTime: '11:00',
})

describe('the date panel draft', () => {
  it('opens a single selection without a range end', () => {
    expect(datePanelDraft(draft({ startDate: '2026-12-09' }))).toEqual({
      mode: PanelMode.SINGLE,
      startDate: '2026-12-09',
      endDate: null,
    })
  })

  it('opens a multi-day selection in range mode', () => {
    expect(datePanelDraft(RANGE)).toEqual({
      mode: PanelMode.RANGE,
      startDate: '2026-12-08',
      endDate: '2026-12-11',
    })
  })

  it('keeps a one-day range in range mode instead of collapsing it', () => {
    expect(datePanelDraft(draft({ startDate: '2026-12-09', endDate: '2026-12-09' }))).toEqual({
      mode: PanelMode.RANGE,
      startDate: '2026-12-09',
      endDate: '2026-12-09',
    })
  })

  it('keeps a chosen start when the mode changes to range', () => {
    const single = selectDatePanelDay(datePanelDraft(EMPTY_DUE_DRAFT), '2026-12-09')
    const ranged = changeDatePanelMode(single, PanelMode.RANGE)

    expect(ranged.startDate).toBe('2026-12-09')
    expect(ranged.endDate).toBeNull()
    expect(resolveDatePanel(ranged)).toBe(DueError.RANGE_INCOMPLETE)
  })
})

describe('the date panel selection', () => {
  it('keeps a range when the mode changes to one day and back', () => {
    const single = changeDatePanelMode(datePanelDraft(RANGE), PanelMode.SINGLE)

    expect(resolveDatePanel(single)).toEqual({ startDate: '2026-12-08', endDate: null })

    const ranged = changeDatePanelMode(single, PanelMode.RANGE)

    expect(resolveDatePanel(ranged)).toEqual({ startDate: '2026-12-08', endDate: '2026-12-11' })
  })

  it('drops an older range end when a day is picked for a single selection', () => {
    const picked = selectDatePanelDay(datePanelDraft(RANGE), '2026-12-09')

    expect(picked.endDate).toBeNull()
    expect(resolveDatePanel(picked)).toEqual({ startDate: '2026-12-09', endDate: null })
  })

  it('reports an incomplete range and a start without a choice', () => {
    const incomplete = selectDatePanelRange(datePanelDraft(EMPTY_DUE_DRAFT), ['2026-12-09', null])

    expect(resolveDatePanel(incomplete)).toBe(DueError.RANGE_INCOMPLETE)
    expect(resolveDatePanel(datePanelDraft(EMPTY_DUE_DRAFT))).toBe(DueError.START_REQUIRED)
  })

  it('reports an end before the start', () => {
    const reversed = selectDatePanelRange(datePanelDraft(EMPTY_DUE_DRAFT), [
      '2026-12-10',
      '2026-12-09',
    ])

    expect(resolveDatePanel(reversed)).toBe(DueError.END_BEFORE_START)
  })
})

describe('the time panel mode', () => {
  it('opens a multi-day draft in range mode even without times', () => {
    expect(timePanelDraft(RANGE)).toEqual({
      mode: PanelMode.RANGE,
      startTime: null,
      endTime: null,
    })
  })

  it('keeps the end time when the mode switches to one hour and back', () => {
    const single = changeTimePanelMode(timePanelDraft(TIMED_RANGE), PanelMode.SINGLE)

    expect(single.endTime).toBe('11:00')
    expect(resolveTimePanel(single, false)).toEqual({ startTime: '09:00', endTime: null })

    const ranged = changeTimePanelMode(single, PanelMode.RANGE)

    expect(resolveTimePanel(ranged, false)).toEqual({ startTime: '09:00', endTime: '11:00' })
  })
})

describe('the time panel validation', () => {
  it('reports a missing start, a missing end and an end not after the start', () => {
    const empty = timePanelDraft(EMPTY_DUE_DRAFT)

    expect(resolveTimePanel(empty, true)).toBe(DueError.START_REQUIRED)
    expect(resolveTimePanel(changeTimePanelMode(empty, PanelMode.RANGE), true)).toBe(
      DueError.RANGE_INCOMPLETE,
    )

    const started = setTimePanelStart(empty, '09:00')

    expect(resolveTimePanel(changeTimePanelMode(started, PanelMode.RANGE), true)).toBe(
      DueError.RANGE_INCOMPLETE,
    )

    const ended = setTimePanelEnd(changeTimePanelMode(started, PanelMode.RANGE), '09:00')

    expect(resolveTimePanel(ended, true)).toBe(DueError.END_BEFORE_START)
    expect(resolveTimePanel(ended, false)).toEqual({ startTime: '09:00', endTime: '09:00' })
  })

  it('normalizes typed times to the wall-clock format', () => {
    const started = setTimePanelStart(timePanelDraft(EMPTY_DUE_DRAFT), '09:00:30')

    expect(started.startTime).toBe('09:00')
    expect(setTimePanelStart(started, '').startTime).toBeNull()
  })
})
