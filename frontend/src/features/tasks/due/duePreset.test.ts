import { describe, expect, it } from 'vitest'
import { businessDateIn } from '../../../shared/date/businessDate'
import { activePreset, applyPresetToDraft, DUE_PRESETS, DuePreset, presetRange } from './duePreset'
import { EMPTY_DUE_DRAFT } from './dueSchedule'
import type { DueDraft } from './dueSchedule'

function draft(overrides: Partial<DueDraft>): DueDraft {
  return { ...EMPTY_DUE_DRAFT, ...overrides }
}

describe('the today and tomorrow presets', () => {
  it('returns dates around the business date', () => {
    expect(presetRange(DuePreset.TODAY, '2026-12-05')).toEqual({
      startDate: '2026-12-05',
      endDate: null,
    })
    expect(presetRange(DuePreset.TOMORROW, '2026-12-05')).toEqual({
      startDate: '2026-12-06',
      endDate: null,
    })
  })
})

describe('the weekend preset', () => {
  it('returns the nearest future Saturday and Sunday', () => {
    expect(presetRange(DuePreset.WEEKEND, '2026-12-02')).toEqual({
      startDate: '2026-12-05',
      endDate: '2026-12-06',
    })
    expect(presetRange(DuePreset.WEEKEND, '2026-12-05')).toEqual({
      startDate: '2026-12-05',
      endDate: '2026-12-06',
    })
    expect(presetRange(DuePreset.WEEKEND, '2026-12-06')).toEqual({
      startDate: '2026-12-12',
      endDate: '2026-12-13',
    })
  })
})

describe('the next-week preset', () => {
  it('returns the next Monday-to-Sunday week, also from Sunday', () => {
    expect(presetRange(DuePreset.NEXT_WEEK, '2026-12-05')).toEqual({
      startDate: '2026-12-07',
      endDate: '2026-12-13',
    })
    expect(presetRange(DuePreset.NEXT_WEEK, '2026-12-06')).toEqual({
      startDate: '2026-12-07',
      endDate: '2026-12-13',
    })
    expect(presetRange(DuePreset.NEXT_WEEK, '2026-12-07')).toEqual({
      startDate: '2026-12-14',
      endDate: '2026-12-20',
    })
  })
})

describe('the active preset', () => {
  it('marks the preset whose dates the draft shows', () => {
    expect(activePreset(draft({ startDate: '2026-12-06' }), '2026-12-05')).toBe(DuePreset.TOMORROW)
    expect(
      activePreset(draft({ startDate: '2026-12-05', endDate: '2026-12-06' }), '2026-12-05'),
    ).toBe(DuePreset.WEEKEND)
    expect(activePreset(draft({ startDate: '2026-12-09' }), '2026-12-05')).toBeNull()
  })

  it('lists every preset once', () => {
    expect(DUE_PRESETS).toEqual([
      DuePreset.TODAY,
      DuePreset.TOMORROW,
      DuePreset.WEEKEND,
      DuePreset.NEXT_WEEK,
    ])
  })

  it('marks the next weekend, not the running one, when today is Sunday', () => {
    expect(
      activePreset(draft({ startDate: '2026-12-12', endDate: '2026-12-13' }), '2026-12-06'),
    ).toBe(DuePreset.WEEKEND)
    expect(
      activePreset(draft({ startDate: '2026-12-05', endDate: '2026-12-06' }), '2026-12-06'),
    ).toBeNull()
  })
})

describe('applying a preset to a draft', () => {
  it('keeps the time part and widens a timed point to its day', () => {
    const changed = applyPresetToDraft(draft({ startDate: '2026-12-09', startTime: '09:00' }), {
      startDate: '2026-12-06',
      endDate: null,
    })

    expect(changed).toEqual(draft({ startDate: '2026-12-06', startTime: '09:00' }))
  })
})

describe('the due-date business date', () => {
  it('uses the business date of the person zone, not the process date', () => {
    const instant = Date.parse('2026-12-05T23:30:00Z')
    const ahead = businessDateIn('Pacific/Kiritimati', instant)
    const behind = businessDateIn('Pacific/Midway', instant)
    expect(ahead).not.toBe(behind)
    expect(presetRange(DuePreset.TODAY, ahead).startDate).toBe(ahead)
    expect(presetRange(DuePreset.TODAY, behind).startDate).toBe(behind)
  })
})
