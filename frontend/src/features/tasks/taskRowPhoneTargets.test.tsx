import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TOUCH_TARGET_REM } from '../../shared/ui'
import type { TaskResponse } from '../../shared/api/generated/types'
import { mockApi } from '../../test/apiAdapter'
import type { ApiResponder } from '../../test/apiAdapter'
import { LIST_WORK, taskListsResponder } from '../../test/taskListsApi'
import { FROZEN_NOW, TASK_TODAY, TASKS_PATH, tasksResponder } from '../../test/tasksApi'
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

const ARCHIVED_TASK: TaskResponse = {
  ...TASK,
  id: 'phone-archived',
  title: 'W archiwum',
  archivedAt: FROZEN_NOW,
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

describe('the row menu on the phone', () => {
  it('gives every item a full touch target', async () => {
    await renderPhone()
    fireEvent.click(await screen.findByRole('button', { name: 'Akcje zadania „Telefon”' }))

    const archive = await screen.findByRole('menuitem', { name: 'Archiwizuj' })
    expect(archive.style.minHeight).toBe(TOUCH_TARGET_REM)
    expect(screen.getByRole('menuitem', { name: 'Przenieś wyżej' }).style.minHeight).toBe(
      TOUCH_TARGET_REM,
    )
  })
})

describe('the section toggles on the phone', () => {
  it('gives the completed and archived controls a full touch target', async () => {
    await renderPhone([TASK, ARCHIVED_TASK])

    const completed = screen.getByRole('region', { name: 'Ukończone' })
    expect(within(completed).getByRole('button', { name: 'Pokaż' }).style.minHeight).toBe(
      TOUCH_TARGET_REM,
    )

    const archived = screen.getByRole('region', { name: 'Zarchiwizowane' })
    expect(
      within(archived).getByRole('button', { name: 'Pokaż zarchiwizowane' }).style.minHeight,
    ).toBe(TOUCH_TARGET_REM)
  })
})
