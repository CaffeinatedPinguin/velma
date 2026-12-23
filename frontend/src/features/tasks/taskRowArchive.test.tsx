import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../../test/apiAdapter'
import type { ApiReply, ApiResponder } from '../../test/apiAdapter'
import { internalFailure, LIST_WORK, taskListsResponder } from '../../test/taskListsApi'
import { FROZEN_NOW, TASK_TODAY, TASKS_PATH, tasksResponder } from '../../test/tasksApi'
import type { TaskResponse } from '../../shared/api/generated/types'
import { renderApp } from '../../test/renderApp'
import { setUpTaskScreens } from '../../test/tasksScreen'

setUpTaskScreens()

const TASK = {
  ...TASK_TODAY,
  id: 'archive-me',
  title: 'Do archiwum',
  listId: LIST_WORK.id,
  position: 1,
}

const ARCHIVED_TASK: TaskResponse = { ...TASK, archivedAt: FROZEN_NOW }

const OTHER = {
  ...TASK,
  id: 'other-task',
  title: 'Inne zadanie',
  position: 2,
}

const ARCHIVE_ERROR = 'Nie udało się zmienić stanu zadania.'

function listResponder(
  tasks: readonly TaskResponse[] = [TASK],
  overrides: Readonly<Record<string, ApiReply | Promise<ApiReply>>> = {},
): ApiResponder {
  const respond = tasksResponder({ tasks, occurrences: [] }, overrides)
  const lists = taskListsResponder()

  return (request) => (request.url.startsWith(TASKS_PATH) ? respond(request) : lists(request))
}

/** The first archive of the task fails, the later ones reach the store. */
function archiveFailingOnce(taskId: string, tasks: readonly TaskResponse[]): ApiResponder {
  let attempts = 0
  const base = tasksResponder({ tasks, occurrences: [] })

  return (request) => {
    if (request.method === 'POST' && request.url === `${TASKS_PATH}/${taskId}/archive`) {
      attempts += 1
      if (attempts === 1) {
        return internalFailure()
      }
    }

    return base(request)
  }
}

function archivedCard(): HTMLElement {
  return screen.getByRole('region', { name: 'Zarchiwizowane' })
}

async function openRowMenu(title: string): Promise<void> {
  fireEvent.click(await screen.findByRole('button', { name: `Akcje zadania „${title}”` }))
}

describe('archiving a task', () => {
  it('asks the server, drops the row and counts it in the archived section', async () => {
    const requests = mockApi(listResponder())

    renderApp(`/lists/${LIST_WORK.id}`)
    const open = await screen.findByRole('region', { name: 'Otwarte' })

    expect(await within(open).findByText('Do archiwum')).toBeTruthy()

    await openRowMenu('Do archiwum')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Archiwizuj' }))

    await waitFor(() => {
      expect(
        requests.some(
          (request) =>
            request.method === 'POST' && request.url === `${TASKS_PATH}/${TASK.id}/archive`,
        ),
      ).toBe(true)
    })
    await waitFor(() => {
      expect(screen.queryByText('Do archiwum')).toBeNull()
    })
    expect(await within(archivedCard()).findByText('1 zadanie')).toBeTruthy()
  })
})

describe('restoring a task', () => {
  it('marks a series only on a row of a repeating task', async () => {
    const series: TaskResponse = { ...ARCHIVED_TASK, id: 'series', recurrence: 'WEEKLY' }

    mockApi(listResponder([{ ...ARCHIVED_TASK, recurrence: null }, series]))
    renderApp(`/lists/${LIST_WORK.id}`)

    fireEvent.click(await screen.findByRole('button', { name: /^Zarchiwizowane/ }))
    await within(archivedCard()).findAllByText('Do archiwum')
    expect(within(archivedCard()).getAllByTitle('Zadanie cykliczne')).toHaveLength(1)
  })

  it('restores an archived task from its own section', async () => {
    const requests = mockApi(listResponder([ARCHIVED_TASK]))

    renderApp(`/lists/${LIST_WORK.id}`)
    fireEvent.click(await screen.findByRole('button', { name: /^Zarchiwizowane/ }))
    const archived = archivedCard()

    expect(await within(archived).findByText('Do archiwum')).toBeTruthy()

    await openRowMenu('Do archiwum')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Przywróć' }))

    await waitFor(() => {
      expect(
        requests.some(
          (request) =>
            request.method === 'POST' && request.url === `${TASKS_PATH}/${TASK.id}/restore`,
        ),
      ).toBe(true)
    })
    const open = await screen.findByRole('region', { name: 'Otwarte' })

    expect(await within(open).findByText('Do archiwum')).toBeTruthy()
  })
})

describe('a failed archive', () => {
  it('keeps the row and retries the same intent', async () => {
    let fail = true
    const base = listResponder()
    const requests = mockApi((request) => {
      if (request.method === 'POST' && request.url === `${TASKS_PATH}/${TASK.id}/archive`) {
        if (fail) {
          fail = false

          return internalFailure()
        }
      }

      return base(request)
    })

    renderApp(`/lists/${LIST_WORK.id}`)
    const open = await screen.findByRole('region', { name: 'Otwarte' })

    await within(open).findByText('Do archiwum')

    await openRowMenu('Do archiwum')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Archiwizuj' }))

    expect(await screen.findByText(ARCHIVE_ERROR)).toBeTruthy()
    expect(within(open).getByText('Do archiwum')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Ponów' }))

    await waitFor(() => {
      expect(screen.queryByText('Do archiwum')).toBeNull()
    })
    expect(
      requests.filter(
        (request) =>
          request.method === 'POST' && request.url === `${TASKS_PATH}/${TASK.id}/archive`,
      ),
    ).toHaveLength(2)
  })
})

describe('a failure of one archived row', () => {
  it('keeps its alert when another row is archived', async () => {
    mockApi(archiveFailingOnce(TASK.id, [TASK, OTHER]))
    renderApp(`/lists/${LIST_WORK.id}`)
    const open = await screen.findByRole('region', { name: 'Otwarte' })

    await within(open).findByText('Do archiwum')

    await openRowMenu('Do archiwum')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Archiwizuj' }))
    expect(await screen.findByText(ARCHIVE_ERROR)).toBeTruthy()

    await openRowMenu('Inne zadanie')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Archiwizuj' }))
    await waitFor(() => {
      expect(within(open).queryByText('Inne zadanie')).toBeNull()
    })
    expect(screen.getByText(ARCHIVE_ERROR)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Ponów' }))
    await waitFor(() => {
      expect(screen.queryByText('Do archiwum')).toBeNull()
    })
    expect(screen.queryByText(ARCHIVE_ERROR)).toBeNull()
  })
})
