import { describe, expect, it } from 'vitest'
import {
  applyTimesToDraft,
  DEFAULT_START_TIME,
  DueError,
  dueDraftFromValue,
  dueScheduleFields,
  dueValueFromDraft,
  exclusiveEnd,
  inclusiveLastDay,
  setAllDayInDraft,
  validateDueDraft,
} from './dueSchedule'
import type { DueDraft, TaskDueValue } from './dueSchedule'

const SINGLE_DAY: TaskDueValue = { kind: 'singleDay', startDate: '2026-12-05' }
const ONE_DAY_RANGE: TaskDueValue = {
  kind: 'dayRange',
  startDate: '2026-12-05',
  endDateExclusive: '2026-12-06',
}
const DAY_RANGE: TaskDueValue = {
  kind: 'dayRange',
  startDate: '2026-12-08',
  endDateExclusive: '2026-12-12',
}
const POINT: TaskDueValue = { kind: 'point', startAt: '2026-12-09T09:00' }
const TIME_RANGE: TaskDueValue = {
  kind: 'timeRange',
  startAt: '2026-12-09T09:00',
  endAt: '2026-12-10T11:30',
}

function draft(overrides: Partial<DueDraft>): DueDraft {
  return { startDate: null, endDate: null, startTime: null, endTime: null, ...overrides }
}

describe('the due-date value', () => {
  it('round-trips every shape through the draft', () => {
    for (const value of [null, SINGLE_DAY, ONE_DAY_RANGE, DAY_RANGE, POINT, TIME_RANGE]) {
      expect(dueValueFromDraft(dueDraftFromValue(value))).toEqual(value)
    }
  })

  it('keeps both stored forms of one day exactly as the API sent them', () => {
    expect(dueScheduleFields(dueValueFromDraft(dueDraftFromValue(SINGLE_DAY)))).toEqual({
      startDate: '2026-12-05',
      endDateExclusive: null,
      startAt: null,
      endAt: null,
    })
    expect(dueScheduleFields(dueValueFromDraft(dueDraftFromValue(ONE_DAY_RANGE)))).toEqual({
      startDate: '2026-12-05',
      endDateExclusive: '2026-12-06',
      startAt: null,
      endAt: null,
    })
  })

  it('converts the inclusive UI range to the exclusive API end at month ends', () => {
    expect(exclusiveEnd('2026-01-31')).toBe('2026-02-01')
    expect(inclusiveLastDay('2026-02-01')).toBe('2026-01-31')
    expect(exclusiveEnd('2026-02-28')).toBe('2026-03-01')
    expect(exclusiveEnd('2028-02-29')).toBe('2028-03-01')
    expect(inclusiveLastDay('2028-03-01')).toBe('2028-02-29')
  })

  it('keeps the inclusive last day when reading a range from the API', () => {
    expect(dueDraftFromValue(DAY_RANGE)).toEqual(
      draft({ startDate: '2026-12-08', endDate: '2026-12-11' }),
    )
  })
})

describe('due-date validation by shape', () => {
  it('rejects an end before the start for a whole-day range', () => {
    expect(validateDueDraft(draft({ startDate: '2026-12-10', endDate: '2026-12-09' }))).toBe(
      DueError.END_BEFORE_START,
    )
  })

  it('rejects a timed range whose end is not after the start', () => {
    expect(
      validateDueDraft(
        draft({
          startDate: '2026-12-09',
          endDate: '2026-12-09',
          startTime: '11:00',
          endTime: '09:00',
        }),
      ),
    ).toBe(DueError.END_BEFORE_START)
    expect(
      validateDueDraft(
        draft({
          startDate: '2026-12-09',
          endDate: '2026-12-09',
          startTime: '09:00',
          endTime: '09:00',
        }),
      ),
    ).toBe(DueError.END_BEFORE_START)
  })

  it('rejects an end without a start', () => {
    expect(validateDueDraft(draft({ endDate: '2026-12-09' }))).toBe(DueError.START_REQUIRED)
  })
})

describe('due-date validation of incomplete input', () => {
  it('rejects a time without a date', () => {
    expect(validateDueDraft(draft({ startTime: '09:00' }))).toBe(DueError.DATE_REQUIRED_FOR_TIME)
  })

  it('rejects a multi-day timed range without an end time', () => {
    expect(
      validateDueDraft(
        draft({ startDate: '2026-12-09', endDate: '2026-12-10', startTime: '09:00' }),
      ),
    ).toBe(DueError.END_TIME_REQUIRED)
  })
})

describe('the due-date transitions', () => {
  const range = draft({ startDate: '2026-12-08', endDate: '2026-12-11' })

  it('keeps a day range when the all-day switch turns off', () => {
    const timed = setAllDayInDraft(range, false)

    expect(timed).toEqual(
      draft({
        startDate: '2026-12-08',
        endDate: '2026-12-11',
        startTime: DEFAULT_START_TIME,
      }),
    )
    expect(validateDueDraft(timed)).toBe(DueError.END_TIME_REQUIRED)
  })

  it('keeps the range end when a single start time is chosen', () => {
    const timed = applyTimesToDraft(range, '09:00', null)

    expect(timed.endDate).toBe('2026-12-11')
    expect(validateDueDraft(timed)).toBe(DueError.END_TIME_REQUIRED)
  })

  it('turns a timed range into a time range once the end time arrives', () => {
    const start = applyTimesToDraft(range, '09:00', null)
    const withEnd = applyTimesToDraft(start, '09:00', '11:00')

    expect(validateDueDraft(withEnd)).toBeNull()
    expect(dueValueFromDraft(withEnd)).toEqual({
      kind: 'timeRange',
      startAt: '2026-12-08T09:00',
      endAt: '2026-12-11T11:00',
    })
  })
})
