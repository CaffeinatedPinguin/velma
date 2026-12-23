import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Recurrence } from '../../../shared/api/generated/enums'
import {
  canAddReminder,
  recurrenceRuleForDue,
  reminderRuleForDue,
} from '../taskEditor/taskEditorModel'
import type { TaskEditorRule } from '../taskEditor/taskEditorModel'
import { withReminder } from '../taskEditor/taskEditorReminders'
import { applyPresetToDraft, presetRange } from './duePreset'
import type { DuePreset } from './duePreset'
import {
  applyDatesToDraft,
  applyTimesToDraft,
  dueDraftFromValue,
  dueValueFromDraft,
  EMPTY_DUE_DRAFT,
  isDueDraftDirty,
  setAllDayInDraft,
  validateDueDraft,
} from './dueSchedule'
import type { DueDraft, DueError, TaskDueValue } from './dueSchedule'

/** What the sheet applies on "Done": the schedule and the two fields that need one. */
export interface DueSheetResult {
  readonly value: TaskDueValue
  readonly reminders: readonly number[]
  readonly recurrence: Recurrence | null
}

export interface DueSheetErrors {
  readonly due?: string | undefined
  readonly reminders?: string | undefined
  readonly recurrence?: string | undefined
}

interface DueScheduleModel {
  readonly draft: DueDraft
  readonly error: DueError | null
  readonly fieldError: string | undefined
  readonly dirty: boolean
  readonly applyPreset: (preset: DuePreset) => void
  readonly applyDates: (startDate: string, endDate: string | null) => void
  readonly applyTimes: (startTime: string | null, endTime: string | null) => void
  readonly setAllDay: (allDay: boolean) => void
  readonly clear: () => void
}

interface DueReminderModel {
  readonly reminders: readonly number[]
  readonly reminderRule: TaskEditorRule | null
  readonly reminderInputError: string | null
  readonly remindersFieldError: string | undefined
  readonly dirty: boolean
  readonly addReminder: (minutes: number) => boolean
  readonly removeReminder: (minutes: number) => void
  readonly clear: () => void
}

interface DueRecurrenceModel {
  readonly recurrence: Recurrence | null
  readonly recurrenceRule: TaskEditorRule | null
  readonly recurrenceFieldError: string | undefined
  readonly dirty: boolean
  readonly setRecurrence: (recurrence: Recurrence | null) => void
  readonly clear: () => void
}

export interface DueDraftModel extends DueScheduleModel, DueReminderModel, DueRecurrenceModel {
  readonly canConfirm: boolean
  readonly canClear: boolean
  readonly confirm: () => void
}

interface DueDraftOptions {
  readonly value: TaskDueValue
  readonly reminders: readonly number[]
  readonly recurrence: Recurrence | null
  readonly today: string
  readonly fieldErrors?: DueSheetErrors | undefined
  readonly onConfirm: (result: DueSheetResult) => void
}

interface ServerErrorModel {
  readonly shown: string | undefined
  readonly dismiss: () => void
}

/**
 * The server error stays visible until the first edit of the draft. The caller
 * clears the prop before a retry, so a new attempt with the same text shows again.
 */
function useServerError(fieldError: string | undefined): ServerErrorModel {
  const [previous, setPrevious] = useState(fieldError)
  const [dismissed, setDismissed] = useState<string | undefined>(undefined)

  if (previous !== fieldError) {
    setPrevious(fieldError)
    setDismissed(undefined)
  }

  return {
    shown: fieldError === dismissed ? undefined : fieldError,
    dismiss: () => {
      setDismissed(fieldError)
    },
  }
}

function useDueSchedule(
  value: TaskDueValue,
  today: string,
  fieldError: string | undefined,
): DueScheduleModel {
  const [draft, setDraft] = useState<DueDraft>(() => dueDraftFromValue(value))
  const serverError = useServerError(fieldError)
  const edit = (change: (current: DueDraft) => DueDraft): void => {
    serverError.dismiss()
    setDraft(change)
  }

  return {
    draft,
    error: validateDueDraft(draft),
    fieldError: serverError.shown,
    dirty: isDueDraftDirty(draft, value),
    applyPreset: (preset) => {
      edit((current) => applyPresetToDraft(current, presetRange(preset, today)))
    },
    applyDates: (startDate, endDate) => {
      edit((current) => applyDatesToDraft(current, startDate, endDate))
    },
    applyTimes: (startTime, endTime) => {
      edit((current) => applyTimesToDraft(current, startTime, endTime))
    },
    setAllDay: (allDay) => {
      edit((current) => setAllDayInDraft(current, allDay))
    },
    clear: () => {
      edit(() => EMPTY_DUE_DRAFT)
    },
  }
}

function sameReminders(left: readonly number[], right: readonly number[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index])
}

function useDueReminders(
  initial: readonly number[],
  due: TaskDueValue,
  fieldError: string | undefined,
): DueReminderModel {
  const { t } = useTranslation()
  const [reminders, setReminders] = useState<readonly number[]>(() => [...initial])
  const [inputError, setInputError] = useState<string | null>(null)
  const serverError = useServerError(fieldError)
  const rule = reminderRuleForDue(due)
  const add = (minutes: number): boolean => {
    if (!canAddReminder(reminders, minutes, rule)) {
      setInputError(rule === null ? t('tasks.error.invalid_reminder') : t(`tasks.error.${rule}`))

      return false
    }

    serverError.dismiss()
    setInputError(null)
    setReminders(withReminder(reminders, minutes))

    return true
  }
  const remove = (minutes: number): void => {
    serverError.dismiss()
    setInputError(null)
    setReminders(reminders.filter((value) => value !== minutes))
  }

  return {
    reminders,
    reminderRule: rule,
    reminderInputError: inputError,
    remindersFieldError: serverError.shown,
    dirty: !sameReminders(reminders, initial),
    addReminder: add,
    removeReminder: remove,
    clear: () => {
      serverError.dismiss()
      setInputError(null)
      setReminders([])
    },
  }
}

function useDueRecurrence(
  initial: Recurrence | null,
  due: TaskDueValue,
  fieldError: string | undefined,
): DueRecurrenceModel {
  const [recurrence, setRecurrence] = useState<Recurrence | null>(initial)
  const serverError = useServerError(fieldError)

  return {
    recurrence,
    recurrenceRule: recurrenceRuleForDue(due, recurrence),
    recurrenceFieldError: serverError.shown,
    dirty: recurrence !== initial,
    setRecurrence: (value) => {
      serverError.dismiss()
      setRecurrence(value)
    },
    clear: () => {
      serverError.dismiss()
      setRecurrence(null)
    },
  }
}

function canConfirmOf(
  schedule: DueScheduleModel,
  reminders: DueReminderModel,
  recurrence: DueRecurrenceModel,
): boolean {
  if (schedule.error !== null || schedule.fieldError !== undefined) {
    return false
  }

  if (reminders.reminders.length > 0 && reminders.reminderRule !== null) {
    return false
  }

  return (
    reminders.remindersFieldError === undefined &&
    recurrence.recurrenceRule === null &&
    recurrence.recurrenceFieldError === undefined
  )
}

function resultOf(
  schedule: DueScheduleModel,
  reminders: DueReminderModel,
  recurrence: DueRecurrenceModel,
): DueSheetResult {
  return {
    value: dueValueFromDraft(schedule.draft),
    reminders: reminders.reminders,
    recurrence: recurrence.recurrence,
  }
}

function isDraftDirty(
  schedule: DueScheduleModel,
  reminders: DueReminderModel,
  recurrence: DueRecurrenceModel,
): boolean {
  return schedule.dirty || reminders.dirty || recurrence.dirty
}

/** Whether the sheet still has a schedule, reminder or rule that Clear would drop. */
function holdsClearableValue(
  value: TaskDueValue,
  reminders: readonly number[],
  recurrence: Recurrence | null,
): boolean {
  return value !== null || reminders.length > 0 || recurrence !== null
}

function confirmation(
  canConfirm: boolean,
  onConfirm: (result: DueSheetResult) => void,
  result: DueSheetResult,
): () => void {
  return () => {
    if (canConfirm) {
      onConfirm(result)
    }
  }
}

/** The whole sheet draft: schedule, reminders and recurrence, applied together on "Done". */
export function useDueDraft(options: DueDraftOptions): DueDraftModel {
  const { value, reminders, recurrence, today, fieldErrors, onConfirm } = options
  const schedule = useDueSchedule(value, today, fieldErrors?.due)
  const due = schedule.error === null ? dueValueFromDraft(schedule.draft) : null
  const reminderState = useDueReminders(reminders, due, fieldErrors?.reminders)
  const recurrenceState = useDueRecurrence(recurrence, due, fieldErrors?.recurrence)
  const canConfirm = canConfirmOf(schedule, reminderState, recurrenceState)
  const dirty = isDraftDirty(schedule, reminderState, recurrenceState)
  const canClear = dirty || holdsClearableValue(value, reminders, recurrence)
  const clear = (): void => {
    schedule.clear()
    reminderState.clear()
    recurrenceState.clear()
  }

  return {
    ...schedule,
    ...reminderState,
    ...recurrenceState,
    dirty,
    canConfirm,
    canClear,
    clear,
    confirm: confirmation(
      canConfirm,
      onConfirm,
      resultOf(schedule, reminderState, recurrenceState),
    ),
  }
}
