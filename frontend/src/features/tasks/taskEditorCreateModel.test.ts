import { describe, expect, it } from 'vitest'
import {
  canSaveDraft,
  isDraftDirty,
  newTaskDraft,
  taskCreateRequest,
} from './taskEditor/taskEditorCreateModel'
import { taskEditorValues } from './taskEditor/taskEditorModel'

const draft = newTaskDraft(null)

describe('the create mode of the task editor', () => {
  it('sends every create field and no zone', () => {
    const values = {
      ...taskEditorValues(draft),
      title: '  Nowe zadanie  ',
      description: '  Opis  ',
      zone: 'Europe/Warsaw',
    }

    expect(taskCreateRequest(values)).toEqual({
      title: 'Nowe zadanie',
      description: 'Opis',
      priority: 'NONE',
      listId: null,
      kanbanColumnId: null,
      tagIds: [],
      startDate: null,
      endDateExclusive: null,
      startAt: null,
      endAt: null,
      recurrence: null,
      reminders: [],
    })
  })

  it('keeps the chosen list and column in the create body', () => {
    const values = {
      ...taskEditorValues(draft),
      title: 'Karta',
      listId: 'list-1',
      kanbanColumnId: 'column-2',
    }

    expect(taskCreateRequest(values)).toMatchObject({
      listId: 'list-1',
      kanbanColumnId: 'column-2',
    })
  })
})

describe('the create draft state', () => {
  it('is clean while empty and dirty after the first character', () => {
    const empty = taskEditorValues(draft)

    expect(isDraftDirty(empty, draft, true)).toBe(false)
    expect(canSaveDraft(empty, draft, true)).toBe(false)

    const typed = { ...empty, title: 'Nowe' }

    expect(isDraftDirty(typed, draft, true)).toBe(true)
    expect(canSaveDraft(typed, draft, true)).toBe(true)
  })

  it('is clean again when the title is cleared back to blanks', () => {
    const empty = taskEditorValues(draft)

    expect(isDraftDirty({ ...empty, title: '   ' }, draft, true)).toBe(false)
  })
})
