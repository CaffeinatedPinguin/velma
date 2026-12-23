import { describe, expect, it } from 'vitest'
import type { TaskResponse } from '../../shared/api/generated/types'
import { LIST_HOME, LIST_WORK } from '../../test/taskListsApi'
import { TASK_TODAY, TODAY } from '../../test/tasksApi'
import {
  canAddReminder,
  isTaskDraftChanged,
  listChoice,
  TaskEditorRule,
  taskEditorSchema,
  taskEditorValues,
  taskUpdateRequest,
} from './taskEditor/taskEditorModel'
import type { TaskEditorValues } from './taskEditor/taskEditorModel'
import { REMINDER_MAX_COUNT } from './taskEditor/taskEditorReminders'

function valuesOf(overrides: Partial<TaskEditorValues> = {}): TaskEditorValues {
  return { ...taskEditorValues(TASK_TODAY), reminders: [], ...overrides }
}

function reminderRule(values: TaskEditorValues): string | undefined {
  const result = taskEditorSchema.safeParse(values)

  return result.success
    ? undefined
    : result.error.issues.find((issue) => issue.path[0] === 'reminders')?.message
}

const NO_SCHEDULE: TaskResponse = { ...TASK_TODAY, startAt: null }
const RANGE: TaskResponse = {
  ...TASK_TODAY,
  startAt: null,
  startDate: TODAY,
  endDateExclusive: '2026-12-10',
}

describe('the reminder rule check', () => {
  it('accepts whole minutes from one minute to one week only once', () => {
    expect(canAddReminder([], 1, null)).toBe(true)
    expect(canAddReminder([], 10_080, null)).toBe(true)
    expect(canAddReminder([], 0, null)).toBe(false)
    expect(canAddReminder([], 10_081, null)).toBe(false)
    expect(canAddReminder([15], 15, null)).toBe(false)
    expect(canAddReminder([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 11, null)).toBe(false)
  })

  it('refuses any value while the schedule rule fails', () => {
    expect(canAddReminder([], 15, TaskEditorRule.REMINDER_REQUIRES_SCHEDULE)).toBe(false)
  })
})

describe('the editor schema reminders', () => {
  it('requires a schedule and forbids a range', () => {
    const noSchedule = valuesOf({ ...taskEditorValues(NO_SCHEDULE), reminders: [15] })

    expect(reminderRule(noSchedule)).toBe(TaskEditorRule.REMINDER_REQUIRES_SCHEDULE)
    const range = valuesOf({ ...taskEditorValues(RANGE), reminders: [15] })

    expect(reminderRule(range)).toBe(TaskEditorRule.REMINDER_NOT_ALLOWED_FOR_RANGE)
  })

  it('rejects duplicates, too many values and out-of-range values', () => {
    const tooMany = Array.from({ length: REMINDER_MAX_COUNT + 1 }, (_, index) => index + 1)

    expect(reminderRule(valuesOf({ reminders: [15, 15] }))).toBe(TaskEditorRule.INVALID_REMINDER)
    expect(reminderRule(valuesOf({ reminders: tooMany }))).toBe(TaskEditorRule.INVALID_REMINDER)
    expect(reminderRule(valuesOf({ reminders: [0] }))).toBe(TaskEditorRule.INVALID_REMINDER)
    expect(reminderRule(valuesOf({ reminders: [10_081] }))).toBe(TaskEditorRule.INVALID_REMINDER)
  })
})

describe('the full update body', () => {
  const TASK: TaskResponse = {
    ...TASK_TODAY,
    listId: LIST_WORK.id,
    kanbanColumnId: 'column-1',
    reminders: [15],
    tagIds: ['tag-home'],
    zone: 'Europe/Warsaw',
  }

  it('keeps the column while the list stays and clears it after a list change', () => {
    expect(taskUpdateRequest(taskEditorValues(TASK), TASK).kanbanColumnId).toBe('column-1')
    const changed = taskUpdateRequest({ ...taskEditorValues(TASK), listId: LIST_HOME.id }, TASK)

    expect(changed.kanbanColumnId).toBeNull()
    expect(changed.reminders).toEqual([15])
    expect(changed.tagIds).toEqual(['tag-home'])
    expect(changed.zone).toBe('Europe/Warsaw')
  })

  it('sends no zone when the schedule is gone', () => {
    const cleared = {
      ...taskEditorValues(TASK),
      startAt: null,
      startDate: null,
      endDateExclusive: null,
      endAt: null,
      reminders: [],
    }

    expect(taskUpdateRequest(cleared, TASK).zone).toBeNull()
  })

  it('compares the same trimmed text that it sends', () => {
    const values = taskEditorValues(TASK)

    expect(isTaskDraftChanged({ ...values, title: `  ${TASK.title}  ` }, TASK)).toBe(false)
    expect(isTaskDraftChanged({ ...values, title: `${TASK.title}!` }, TASK)).toBe(true)
  })
})

describe('preserving due-time precision in the editor', () => {
  it('preserves due seconds unless the corresponding minute changes', () => {
    const timed: TaskResponse = {
      ...TASK_TODAY,
      startAt: '2026-12-08T09:30:42',
      endAt: '2026-12-08T10:45:17',
    }
    const values = taskEditorValues(timed)

    expect(taskUpdateRequest({ ...values, title: values.title + '!' }, timed)).toMatchObject({
      startAt: timed.startAt,
      endAt: timed.endAt,
    })
    expect(taskUpdateRequest({ ...values, startAt: '2026-12-08T09:31' }, timed).startAt).toBe(
      '2026-12-08T09:31',
    )
  })
})

describe('saving a valid sub-minute time range', () => {
  it('allows saving unrelated fields without changing the range', () => {
    const timed: TaskResponse = {
      ...TASK_TODAY,
      startDate: null,
      endDateExclusive: null,
      reminders: [],
      startAt: '2026-12-08T12:30:10',
      endAt: '2026-12-08T12:30:45',
    }
    const values = taskEditorValues(timed)

    expect(taskEditorSchema.safeParse({ ...values, title: values.title + '!' }).success).toBe(true)
    expect(taskUpdateRequest({ ...values, title: values.title + '!' }, timed)).toMatchObject({
      startAt: timed.startAt,
      endAt: timed.endAt,
    })
  })
})
describe('a list choice in the editor', () => {
  const VALUES = valuesOf({
    listId: LIST_WORK.id,
    kanbanColumnId: 'column-1',
  })

  it('keeps the chosen column when the list does not change', () => {
    expect(listChoice(VALUES, LIST_WORK.id)).toBeNull()
    expect(listChoice({ ...VALUES, listId: null }, null)).toBeNull()
  })

  it('clears the column when another list is chosen', () => {
    expect(listChoice(VALUES, LIST_HOME.id)).toEqual({
      listId: LIST_HOME.id,
      kanbanColumnId: null,
    })
    expect(listChoice(VALUES, null)).toEqual({ listId: null, kanbanColumnId: null })
  })
})
