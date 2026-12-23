import { z } from 'zod'
import { dayjs } from '../../../shared/date/dayjs'
import {
  TASK_UPDATE_REQUEST_DESCRIPTION_MAX_LENGTH,
  TASK_UPDATE_REQUEST_TITLE_MAX_LENGTH,
} from '../../../shared/api/generated/limits'
import { Recurrence, TaskPriority } from '../../../shared/api/generated/enums'
import type { TaskResponse, TaskUpdateRequest } from '../../../shared/api/generated/types'
import { dueStartDay, dueValueFromTask, isRangeDue } from '../due/dueSchedule'
import type { TaskDueValue } from '../due/dueSchedule'
import { formatDueProperty } from '../due/dueFormat'
import type { DueDayLabels } from '../due/dueFormat'
import {
  REMINDER_MAX_COUNT,
  REMINDER_MINUTES_MAX,
  REMINDER_MINUTES_MIN,
} from './taskEditorReminders'

/** The API limit of tags on one task. */
export const TASK_TAGS_MAX_COUNT = 20

const SUNDAY = 0
const SATURDAY = 6
const WEEKEND_DAYS: readonly number[] = [SUNDAY, SATURDAY]

export const TaskEditorProperty = {
  DUE: 'due',
  LIST: 'list',
  COLUMN: 'column',
  PRIORITY: 'priority',
  RECURRENCE: 'recurrence',
  REMINDERS: 'reminders',
  TAGS: 'tags',
  ALL: 'all',
} as const

export type TaskEditorProperty = (typeof TaskEditorProperty)[keyof typeof TaskEditorProperty]

export const TaskEditorRule = {
  TITLE_INVALID: 'task_title_invalid',
  DESCRIPTION_INVALID: 'task_description_invalid',
  TAGS_TOO_MANY: 'task_tags_too_many',
  INVALID_SCHEDULE: 'invalid_schedule',
  INVALID_SCHEDULE_RANGE: 'invalid_schedule_range',
  INVALID_REMINDER: 'invalid_reminder',
  REMINDER_REQUIRES_SCHEDULE: 'reminder_requires_schedule',
  REMINDER_NOT_ALLOWED_FOR_RANGE: 'reminder_not_allowed_for_range',
  RECURRENCE_REQUIRES_SCHEDULE: 'recurrence_requires_schedule',
  RECURRENCE_NOT_ALLOWED_FOR_RANGE: 'recurrence_not_allowed_for_multi_day_range',
  RECURRENCE_WEEKDAYS_ANCHOR_INVALID: 'recurrence_weekdays_anchor_invalid',
} as const

export type TaskEditorRule = (typeof TaskEditorRule)[keyof typeof TaskEditorRule]

const reminderRule = z
  .number()
  .int({ error: TaskEditorRule.INVALID_REMINDER })
  .min(REMINDER_MINUTES_MIN, { error: TaskEditorRule.INVALID_REMINDER })
  .max(REMINDER_MINUTES_MAX, { error: TaskEditorRule.INVALID_REMINDER })

function uniqueReminders(reminders: readonly number[]): boolean {
  return new Set(reminders).size === reminders.length
}

const taskEditorShape = {
  title: z
    .string()
    .max(TASK_UPDATE_REQUEST_TITLE_MAX_LENGTH, { error: TaskEditorRule.TITLE_INVALID })
    .refine((value) => value.trim().length > 0, { error: TaskEditorRule.TITLE_INVALID }),
  description: z
    .string()
    .max(TASK_UPDATE_REQUEST_DESCRIPTION_MAX_LENGTH, { error: TaskEditorRule.DESCRIPTION_INVALID }),
  startDate: z.string().nullable(),
  endDateExclusive: z.string().nullable(),
  startAt: z.string().nullable(),
  endAt: z.string().nullable(),
  listId: z.string().nullable(),
  kanbanColumnId: z.string().nullable(),
  priority: z.enum(TaskPriority),
  recurrence: z.enum(Recurrence).nullable(),
  reminders: z
    .array(reminderRule)
    .max(REMINDER_MAX_COUNT, { error: TaskEditorRule.INVALID_REMINDER })
    .refine(uniqueReminders, { error: TaskEditorRule.INVALID_REMINDER }),
  tagIds: z.array(z.string()).max(TASK_TAGS_MAX_COUNT, { error: TaskEditorRule.TAGS_TOO_MANY }),
  zone: z.string().nullable(),
}

function refineSchedule(values: TaskEditorValues, context: z.RefinementCtx): void {
  if (values.startDate !== null && values.startAt !== null) {
    context.addIssue({
      code: 'custom',
      path: ['startDate'],
      message: TaskEditorRule.INVALID_SCHEDULE,
    })
  }

  if (values.endDateExclusive !== null) {
    const invalidDate = values.startDate === null || values.endDateExclusive <= values.startDate

    if (invalidDate) {
      context.addIssue({
        code: 'custom',
        path: ['endDateExclusive'],
        message: TaskEditorRule.INVALID_SCHEDULE_RANGE,
      })
    }
  }

  if (values.endAt !== null) {
    const invalidTime = values.startAt === null || values.endAt <= values.startAt

    if (invalidTime) {
      context.addIssue({
        code: 'custom',
        path: ['endAt'],
        message: TaskEditorRule.INVALID_SCHEDULE_RANGE,
      })
    }
  }
}

/** The reminder rule for a due value: no schedule and a range are both invalid. */
export function reminderRuleForDue(due: TaskDueValue): TaskEditorRule | null {
  if (due === null) {
    return TaskEditorRule.REMINDER_REQUIRES_SCHEDULE
  }

  return isRangeDue(due) ? TaskEditorRule.REMINDER_NOT_ALLOWED_FOR_RANGE : null
}

function reminderScheduleRule(values: TaskEditorValues): TaskEditorRule | null {
  return reminderRuleForDue(dueValueFromTask(values))
}

function refineReminders(values: TaskEditorValues, context: z.RefinementCtx): void {
  const rule = reminderScheduleRule(values)

  if (values.reminders.length === 0 || rule === null) {
    return
  }

  context.addIssue({ code: 'custom', path: ['reminders'], message: rule })
}

function isWeekend(date: string): boolean {
  return WEEKEND_DAYS.includes(dayjs(date).day())
}

/** The recurrence rule for a due value and a rule; null means the choice is allowed. */
export function recurrenceRuleForDue(
  due: TaskDueValue,
  recurrence: Recurrence | null,
): TaskEditorRule | null {
  if (recurrence === null) {
    return null
  }

  if (due === null) {
    return TaskEditorRule.RECURRENCE_REQUIRES_SCHEDULE
  }

  if (isRangeDue(due)) {
    return TaskEditorRule.RECURRENCE_NOT_ALLOWED_FOR_RANGE
  }

  const startDay = dueStartDay(due)

  if (recurrence === Recurrence.WEEKDAYS && startDay !== null && isWeekend(startDay)) {
    return TaskEditorRule.RECURRENCE_WEEKDAYS_ANCHOR_INVALID
  }

  return null
}

function recurrenceRule(values: TaskEditorValues): TaskEditorRule | null {
  return recurrenceRuleForDue(dueValueFromTask(values), values.recurrence)
}

function refineRecurrence(values: TaskEditorValues, context: z.RefinementCtx): void {
  const rule = recurrenceRule(values)

  if (rule !== null) {
    context.addIssue({ code: 'custom', path: ['recurrence'], message: rule })
  }
}

export const taskEditorSchema = z.object(taskEditorShape).superRefine((values, context) => {
  refineSchedule(values, context)
  refineReminders(values, context)
  refineRecurrence(values, context)
})

export type TaskEditorValues = z.infer<typeof taskEditorSchema>

/** The editable copy of the task; every API field is present from the first render. */
/** Keep server precision in the draft; time controls display and edit minutes only. */
export function taskEditorValues(task: TaskResponse): TaskEditorValues {
  return {
    title: task.title,
    description: task.description ?? '',
    startDate: task.startDate ?? null,
    endDateExclusive: task.endDateExclusive ?? null,
    startAt: task.startAt ?? null,
    endAt: task.endAt ?? null,
    listId: task.listId ?? null,
    kanbanColumnId: task.kanbanColumnId ?? null,
    priority: task.priority,
    recurrence: task.recurrence ?? null,
    reminders: [...task.reminders],
    tagIds: [...task.tagIds],
    zone: task.zone ?? null,
  }
}

/** The due sheet value of the current draft. */
export function dueValueOf(values: TaskEditorValues): TaskDueValue {
  return dueValueFromTask(values)
}

/** The compact due sentence of the property bar; null means no schedule. */
export function dueSummaryOf(
  values: TaskEditorValues,
  today: string,
  locale: string,
  labels: DueDayLabels,
): string | null {
  return formatDueProperty(values, today, locale, labels)
}

function columnAfterListChange(values: TaskEditorValues, task: TaskResponse): string | null {
  return values.listId === (task.listId ?? null) ? values.kanbanColumnId : null
}

/** Choosing another list drops the column; choosing the list already there leaves both values alone. */
export function listChoice(
  values: TaskEditorValues,
  listId: string | null,
): Pick<TaskEditorValues, 'listId' | 'kanbanColumnId'> | null {
  if (values.listId === listId) {
    return null
  }

  return { listId, kanbanColumnId: null }
}

/** The text as the API stores it: without surrounding blanks and without an empty description. */
export function normalizedTaskEditorValues(values: TaskEditorValues): TaskEditorValues {
  return {
    ...values,
    title: values.title.trim(),
    description: values.description.trim(),
  }
}

/** The full body, so one changed value keeps the reminders, tags, column and zone; no due, no zone. */
export function taskUpdateRequest(values: TaskEditorValues, task: TaskResponse): TaskUpdateRequest {
  const normalized = normalizedTaskEditorValues(values)
  // The editor only exposes minute precision. Keep stored seconds when that
  // minute has not changed, so editing an unrelated field preserves the due time.
  const preserveSeconds = (
    value: string | null,
    stored: string | null | undefined,
  ): string | null => (value !== null && stored?.startsWith(value) ? stored : value)

  return {
    title: normalized.title,
    description: normalized.description === '' ? null : normalized.description,
    startDate: normalized.startDate,
    endDateExclusive: normalized.endDateExclusive,
    startAt: preserveSeconds(normalized.startAt, task.startAt),
    endAt: preserveSeconds(normalized.endAt, task.endAt),
    listId: normalized.listId,
    kanbanColumnId: columnAfterListChange(normalized, task),
    priority: normalized.priority,
    recurrence: normalized.recurrence,
    reminders: [...normalized.reminders].sort((left, right) => left - right),
    tagIds: [...normalized.tagIds],
    zone: dueValueFromTask(normalized) === null ? null : normalized.zone,
  }
}

/** Whether the draft would change the task; compares the same trimmed body that the save sends. */
export function isTaskDraftChanged(values: TaskEditorValues, task: TaskResponse): boolean {
  const draft = taskUpdateRequest(values, task)
  const stored = taskUpdateRequest(taskEditorValues(task), task)

  return JSON.stringify(draft) !== JSON.stringify(stored)
}

/** Whether the client-side rule check lets the value in; the server checks it again. */
export function canAddReminder(
  reminders: readonly number[],
  minutes: number,
  rule: TaskEditorRule | null,
): boolean {
  return (
    rule === null &&
    Number.isInteger(minutes) &&
    minutes >= REMINDER_MINUTES_MIN &&
    minutes <= REMINDER_MINUTES_MAX &&
    reminders.length < REMINDER_MAX_COUNT &&
    !reminders.includes(minutes)
  )
}
