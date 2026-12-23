import { dayjs } from '../../../shared/date/dayjs'
import type { DueDraft } from './dueSchedule'

const LOCAL_DATE_FORMAT = 'YYYY-MM-DD'
const ONE_DAY = 1
const MONDAY = 1
const SATURDAY = 6
const DAYS_IN_WEEK = 7

export const DuePreset = {
  TODAY: 'today',
  TOMORROW: 'tomorrow',
  WEEKEND: 'weekend',
  NEXT_WEEK: 'nextWeek',
} as const

export type DuePreset = (typeof DuePreset)[keyof typeof DuePreset]

/** The order of the preset buttons, also used by the translation test. */
export const DUE_PRESETS: readonly DuePreset[] = Object.values(DuePreset)

/** A preset is a date choice only; the time part of the draft stays as it is. */
interface DuePresetRange {
  readonly startDate: string
  readonly endDate: string | null
}

function addDays(date: string, days: number): string {
  return dayjs(date).add(days, 'day').format(LOCAL_DATE_FORMAT)
}

// The owner chose the nearest future weekend: on Sunday "Ten weekend" means the
// next Saturday and Sunday, never the weekend that ends today.
function weekendRange(today: string): DuePresetRange {
  const startDate = addDays(today, SATURDAY - dayjs(today).day())

  return { startDate, endDate: addDays(startDate, ONE_DAY) }
}

function nextWeekRange(today: string): DuePresetRange {
  const day = dayjs(today).day()
  const offset = day === MONDAY ? DAYS_IN_WEEK : (DAYS_IN_WEEK + MONDAY - day) % DAYS_IN_WEEK
  const startDate = addDays(today, offset)

  return { startDate, endDate: addDays(startDate, DAYS_IN_WEEK - ONE_DAY) }
}

/** `today` is the business date in the person's zone, never the process date. */
export function presetRange(preset: DuePreset, today: string): DuePresetRange {
  switch (preset) {
    case DuePreset.TODAY:
      return { startDate: today, endDate: null }
    case DuePreset.TOMORROW:
      return { startDate: addDays(today, ONE_DAY), endDate: null }
    case DuePreset.WEEKEND:
      return weekendRange(today)
    case DuePreset.NEXT_WEEK:
      return nextWeekRange(today)
  }
}

/** A preset is a date choice only; the time part of the draft stays as it is. */
export function applyPresetToDraft(draft: DueDraft, range: DuePresetRange): DueDraft {
  return {
    ...draft,
    startDate: range.startDate,
    endDate: range.endDate ?? (draft.endTime === null ? null : range.startDate),
  }
}

function draftMatchesPreset(draft: DueDraft, range: DuePresetRange): boolean {
  if (draft.startDate !== range.startDate) {
    return false
  }

  if (range.endDate === null) {
    return draft.endDate === null || draft.endDate === range.startDate
  }

  return draft.endDate === range.endDate
}

/** The preset whose dates the draft shows, so the button can stay highlighted. */
export function activePreset(draft: DueDraft, today: string): DuePreset | null {
  return DUE_PRESETS.find((preset) => draftMatchesPreset(draft, presetRange(preset, today))) ?? null
}
