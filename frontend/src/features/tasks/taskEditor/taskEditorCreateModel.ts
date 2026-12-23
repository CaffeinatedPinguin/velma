import { TaskPriority } from '../../../shared/api/generated/enums'
import type { CreateTaskRequest, TaskResponse } from '../../../shared/api/generated/types'
import { isTaskDraftChanged, normalizedTaskEditorValues, taskEditorValues } from './taskEditorModel'
import type { TaskEditorValues } from './taskEditorModel'

/** The empty task the create mode edits; the server ignores its id and derived fields. */
export function newTaskDraft(listId: string | null): TaskResponse {
  return {
    id: '',
    title: '',
    description: null,
    priority: TaskPriority.NONE,
    listId,
    kanbanColumnId: null,
    tagIds: [],
    recurrence: null,
    reminders: [],
    zone: null,
    startDate: null,
    endDateExclusive: null,
    startAt: null,
    endAt: null,
    overdue: false,
    createdAt: '',
  }
}

/**
 * The create body of the draft. `CreateTaskRequest` has no zone: the server
 * takes the effective zone of the person, so the editor never sends one here.
 */
export function taskCreateRequest(values: TaskEditorValues): CreateTaskRequest {
  const normalized = normalizedTaskEditorValues(values)

  return {
    title: normalized.title,
    description: normalized.description === '' ? null : normalized.description,
    priority: normalized.priority,
    listId: normalized.listId,
    kanbanColumnId: normalized.kanbanColumnId,
    tagIds: [...normalized.tagIds],
    startDate: normalized.startDate,
    endDateExclusive: normalized.endDateExclusive,
    startAt: normalized.startAt,
    endAt: normalized.endAt,
    recurrence: normalized.recurrence,
    reminders: [...normalized.reminders].sort((left, right) => left - right),
  }
}

/** Whether the draft would change what the editor saves, in the create or the update mode. */
export function isDraftDirty(
  values: TaskEditorValues,
  task: TaskResponse,
  create: boolean,
): boolean {
  if (!create) {
    return isTaskDraftChanged(values, task)
  }

  const draft = taskCreateRequest(values)
  const stored = taskCreateRequest(taskEditorValues(task))

  return JSON.stringify(draft) !== JSON.stringify(stored)
}

/** Whether the save has something to send: a title in create mode, a change in edit mode. */
export function canSaveDraft(
  values: TaskEditorValues,
  task: TaskResponse,
  create: boolean,
): boolean {
  return create ? values.title.trim().length > 0 : isTaskDraftChanged(values, task)
}
