import type { TFunction } from 'i18next'

/** The API rule for a reminder: whole minutes from one minute to one week. */
export const REMINDER_MINUTES_MIN = 1
export const REMINDER_MINUTES_MAX = 10_080
export const REMINDER_MAX_COUNT = 10

const REMINDER_FIVE_MINUTES = 5
const REMINDER_FIFTEEN_MINUTES = 15

export const REMINDER_MINUTES_PER_HOUR = 60
export const REMINDER_MINUTES_PER_DAY = 1_440

export const ReminderPresetKey = {
  FIVE: 'five',
  FIFTEEN: 'fifteen',
  HOUR: 'hour',
  DAY: 'day',
} as const

export type ReminderPresetKey = (typeof ReminderPresetKey)[keyof typeof ReminderPresetKey]

export interface ReminderPreset {
  readonly minutes: number
  readonly key: ReminderPresetKey
}

/** The ready values the sheet offers; each key names its translation. */
export const REMINDER_PRESETS: readonly ReminderPreset[] = [
  { minutes: REMINDER_FIVE_MINUTES, key: ReminderPresetKey.FIVE },
  { minutes: REMINDER_FIFTEEN_MINUTES, key: ReminderPresetKey.FIFTEEN },
  { minutes: REMINDER_MINUTES_PER_HOUR, key: ReminderPresetKey.HOUR },
  { minutes: REMINDER_MINUTES_PER_DAY, key: ReminderPresetKey.DAY },
]

/** A short reminder value of the property bar, for example "15 min" or "1 godz.". */
export function reminderText(minutes: number, t: TFunction): string {
  if (minutes % REMINDER_MINUTES_PER_DAY === 0) {
    return t('tasks.editor.reminderValue.days', { count: minutes / REMINDER_MINUTES_PER_DAY })
  }

  if (minutes % REMINDER_MINUTES_PER_HOUR === 0) {
    return t('tasks.editor.reminderValue.hours', { count: minutes / REMINDER_MINUTES_PER_HOUR })
  }

  return t('tasks.editor.reminderValue.minutes', { count: minutes })
}

/** Adds one whole minute value to a reminder list, keeping the API order. */
export function withReminder(reminders: readonly number[], minutes: number): number[] {
  return [...reminders, minutes].sort((left, right) => left - right)
}
