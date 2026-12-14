import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../../test/apiAdapter'
import type { ApiResponder } from '../../test/apiAdapter'
import { DragKey, pressDragKey, startKeyboardDrag, stubRowRects } from '../../test/taskListDrag'
import { LIST_WORK, taskListsResponder } from '../../test/taskListsApi'
import { TASK_TODAY, TASKS_PATH, tasksResponder } from '../../test/tasksApi'
import type { TaskDataset } from '../../test/tasksApi'
import { renderApp } from '../../test/renderApp'
import { setUpTaskScreens } from '../../test/tasksScreen'
import { setPrecisePointer } from '../../test/viewport'

setUpTaskScreens()

const FIRST = {
  ...TASK_TODAY,
  id: 'first',
  title: 'Pierwsze',
  listId: LIST_WORK.id,
  position: 1,
}
const SECOND = {
  ...TASK_TODAY,
  id: 'second',
  title: 'Drugie',
  listId: LIST_WORK.id,
  position: 2,
}
const THIRD = {
  ...TASK_TODAY,
  id: 'third',
  title: 'Trzecie',
  listId: LIST_WORK.id,
  position: 3,
}

const DATASET: TaskDataset = { tasks: [FIRST, SECOND, THIRD], occurrences: [] }

function listResponder(): ApiResponder {
  const tasks = tasksResponder(DATASET)
  const lists = taskListsResponder()
  return (request) => (request.url.startsWith(TASKS_PATH) ? tasks(request) : lists(request))
}

function targetRow(): Element | null {
  return screen.getByText('Drugie').closest('li')
}

async function openRows(): Promise<void> {
  await screen.findByRole('region', { name: 'Otwarte' })
  stubRowRects()
}

describe('the drop target mark', () => {
  it('marks the row under the dragged row and clears it after a drop', async () => {
    setPrecisePointer(true)
    mockApi(listResponder())
    renderApp(`/lists/${LIST_WORK.id}`)
    await openRows()

    await startKeyboardDrag('Przeciągnij zadanie „Pierwsze”')
    await pressDragKey(DragKey.DOWN)
    expect(targetRow()?.hasAttribute('data-over')).toBe(true)

    await pressDragKey(DragKey.DROP)
    await waitFor(() => {
      expect(targetRow()?.hasAttribute('data-over')).toBe(false)
    })
  })

  it('clears the mark when the drag is cancelled', async () => {
    setPrecisePointer(true)
    mockApi(listResponder())
    renderApp(`/lists/${LIST_WORK.id}`)
    await openRows()

    await startKeyboardDrag('Przeciągnij zadanie „Pierwsze”')
    await pressDragKey(DragKey.DOWN)
    expect(targetRow()?.hasAttribute('data-over')).toBe(true)

    await pressDragKey(DragKey.CANCEL)
    await waitFor(() => {
      expect(targetRow()?.hasAttribute('data-over')).toBe(false)
    })
  })
})
