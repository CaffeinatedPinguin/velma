import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { TaskResponse } from '../../shared/api/generated/types'
import { mockApi } from '../../test/apiAdapter'
import type { ApiResponder } from '../../test/apiAdapter'
import { LIST_WORK, taskListsResponder } from '../../test/taskListsApi'
import { TASK_TODAY, TASKS_PATH, tasksResponder } from '../../test/tasksApi'
import { renderApp } from '../../test/renderApp'
import { setUpTaskScreens } from '../../test/tasksScreen'
import { PHONE_WIDTH, viewport } from '../../test/viewport'

setUpTaskScreens()

const TASK = {
  ...TASK_TODAY,
  id: 'phone-target',
  title: 'Telefon',
  listId: LIST_WORK.id,
  position: 1,
}

function listResponder(tasks: readonly TaskResponse[] = [TASK]): ApiResponder {
  const respond = tasksResponder({ tasks, occurrences: [] })
  const lists = taskListsResponder()

  return (request) => (request.url.startsWith(TASKS_PATH) ? respond(request) : lists(request))
}

async function renderPhone(tasks: readonly TaskResponse[] = [TASK]): Promise<void> {
  viewport(PHONE_WIDTH)
  mockApi(listResponder(tasks))
  renderApp(`/lists/${LIST_WORK.id}`)
  await screen.findByRole('region', { name: 'Otwarte' })
}

// A row without any metadata would otherwise expose a second button named like
// the title, because the touch activator wraps the title button.
const BARE_TASK: TaskResponse = {
  ...TASK,
  id: 'phone-bare',
  title: 'Bez metadanych',
  priority: 'NONE',
  startAt: null,
  endAt: null,
  startDate: null,
  endDateExclusive: null,
  dueDay: null,
  createdAt: '2026-12-01T08:00:00Z',
  recurrence: null,
  tagIds: [],
}

describe('the touch drag activator name', () => {
  it('keeps the title the only button with that name', async () => {
    await renderPhone([BARE_TASK])

    const titles = screen.getAllByRole('button', { name: BARE_TASK.title })

    expect(titles).toHaveLength(1)
  })
})

describe('the touch keyboard on a title', () => {
  it('opens the preview when the title is tapped', async () => {
    await renderPhone()

    const title = screen.getByRole('button', { name: TASK.title })

    fireEvent.click(title)
    expect(await screen.findByRole('button', { name: 'Edytuj' })).toBeTruthy()
  })
})
