import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../../test/apiAdapter'
import type { ApiResponder } from '../../test/apiAdapter'
import { DragKey, pressDragKey, startKeyboardDrag, stubRowRects } from '../../test/taskListDrag'
import { LIST_WORK, taskListsResponder } from '../../test/taskListsApi'
import { TASK_TODAY, TASKS_PATH, tasksResponder } from '../../test/tasksApi'
import { renderApp } from '../../test/renderApp'
import { setUpTaskScreens } from '../../test/tasksScreen'
import { setPrecisePointer } from '../../test/viewport'

setUpTaskScreens()

const FIRST = {
  ...TASK_TODAY,
  id: 'tooltip-first',
  title: 'Pierwsze',
  listId: LIST_WORK.id,
  position: 1,
}

const SECOND = {
  ...TASK_TODAY,
  id: 'tooltip-second',
  title: 'Drugie',
  listId: LIST_WORK.id,
  position: 2,
}

function listResponder(): ApiResponder {
  const respond = tasksResponder({ tasks: [FIRST, SECOND], occurrences: [] })
  const lists = taskListsResponder()

  return (request) => (request.url.startsWith(TASKS_PATH) ? respond(request) : lists(request))
}

describe('the handle tooltip', () => {
  it('is hidden while the row is dragged', async () => {
    setPrecisePointer(true)
    mockApi(listResponder())
    renderApp(`/lists/${LIST_WORK.id}`)
    await screen.findByRole('region', { name: 'Otwarte' })
    stubRowRects()
    const handleName = 'Przeciągnij zadanie „Pierwsze”'

    fireEvent.focus(screen.getByRole('button', { name: handleName }))
    expect(await screen.findByRole('tooltip')).toBeTruthy()

    await startKeyboardDrag(handleName)
    await pressDragKey(DragKey.DOWN)
    expect(screen.getByText('Pierwsze').closest('li')?.hasAttribute('data-dragging')).toBe(true)
    expect(screen.queryByRole('tooltip')).toBeNull()
    await pressDragKey(DragKey.DROP)
  })
})
