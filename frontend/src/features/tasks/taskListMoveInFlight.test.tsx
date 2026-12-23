import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { TaskListResponse } from '../../shared/api/generated/types'
import { mockApi } from '../../test/apiAdapter'
import type { ApiReply } from '../../test/apiAdapter'
import {
  CATALOG,
  LIST_HOME,
  LIST_WORK,
  TASK_LISTS_PATH,
  internalFailure,
  listParams,
  taskListPage,
  taskListPath,
  taskListsResponder,
} from '../../test/taskListsApi'
import { openListMenu, setUpTaskListsScreen } from '../../test/taskListsScreen'
import { renderApp } from '../../test/renderApp'
import { setPrecisePointer } from '../../test/viewport'

setUpTaskListsScreen()

const NEW_LIST: TaskListResponse = {
  id: '55555555-5555-4555-8555-555555555555',
  name: 'Nowe',
  position: 5,
  archived: false,
}

function putRequests(requests: ReturnType<typeof mockApi>) {
  return requests.filter((request) => request.method === 'PUT')
}

function handleOf(name: string): HTMLElement {
  return screen.getByRole('button', { name: `Przeciągnij listę „${name}”` })
}

async function startPendingMove(): Promise<{
  requests: ReturnType<typeof mockApi>
  release: () => void
}> {
  let release: (() => void) | undefined
  const base = taskListsResponder()
  const requests = mockApi((request) => {
    if (request.method === 'PUT' && request.url === `${taskListPath(LIST_HOME.id)}/position`) {
      return new Promise<ApiReply>((resolve) => {
        release = () => {
          resolve({ status: 200, data: CATALOG.active })
        }
      })
    }

    return base(request)
  })

  setPrecisePointer(true)
  renderApp('/lists')
  await screen.findAllByText('Praca')
  openListMenu('Dom')
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Przenieś wyżej' }))
  await waitFor(() => {
    expect(putRequests(requests)).toHaveLength(1)
  })

  return { requests, release: () => release?.() }
}

async function startFailedMove(): Promise<ReturnType<typeof mockApi>> {
  let fail = true
  let active: TaskListResponse[] = [LIST_WORK, LIST_HOME]
  const base = taskListsResponder()
  const requests = mockApi((request) => {
    if (
      request.method === 'GET' &&
      request.url === TASK_LISTS_PATH &&
      listParams(request).archived !== true
    ) {
      return { status: 200, data: taskListPage(active) }
    }

    if (request.method === 'PUT' && request.url === `${taskListPath(LIST_WORK.id)}/position`) {
      if (fail) {
        fail = false
        active = [LIST_WORK, NEW_LIST, { ...LIST_HOME, position: 7 }]

        return internalFailure()
      }

      return { status: 200, data: active }
    }

    return base(request)
  })

  renderApp('/lists')
  await screen.findAllByText('Praca')
  openListMenu('Praca')
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Przenieś niżej' }))

  return requests
}

describe('a move in flight', () => {
  it('keeps the handle and the next menu move disabled until it settles', async () => {
    const { requests, release } = await startPendingMove()

    expect(handleOf('Dom').getAttribute('aria-disabled')).toBe('true')

    openListMenu('Praca')
    const moveDown = await screen.findByRole('menuitem', { name: 'Przenieś niżej' })

    expect(moveDown.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(moveDown)
    expect(putRequests(requests)).toHaveLength(1)

    release()
    await waitFor(() => {
      expect(handleOf('Dom').getAttribute('aria-disabled')).toBe('false')
    })
  })

  it('retries the intent against the catalog of that moment', async () => {
    const requests = await startFailedMove()

    expect(await screen.findByText('Nie udało się zmienić kolejności list.')).toBeTruthy()
    expect((await screen.findAllByText('Nowe')).length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'Ponów zmianę kolejności' }))
    await waitFor(() => {
      expect(putRequests(requests)).toHaveLength(2)
    })
    expect(JSON.parse(putRequests(requests)[1]?.data as string)).toEqual({
      targetPosition: NEW_LIST.position,
    })
  })
})

describe('a retry without a target', () => {
  it('drops the alert instead of leaving a retry with no way out', async () => {
    let active: TaskListResponse[] = [LIST_WORK, LIST_HOME]
    const base = taskListsResponder()
    const requests = mockApi((request) => {
      if (
        request.method === 'GET' &&
        request.url === TASK_LISTS_PATH &&
        listParams(request).archived !== true
      ) {
        return { status: 200, data: taskListPage(active) }
      }

      if (request.method === 'PUT' && request.url === `${taskListPath(LIST_HOME.id)}/position`) {
        active = [LIST_HOME]

        return internalFailure()
      }

      return base(request)
    })

    renderApp('/lists')
    await screen.findAllByText('Praca')
    openListMenu('Dom')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Przenieś wyżej' }))

    expect(await screen.findByText('Nie udało się zmienić kolejności list.')).toBeTruthy()
    await waitFor(() => {
      expect(putRequests(requests)).toHaveLength(1)
    })

    fireEvent.click(screen.getByRole('button', { name: 'Ponów zmianę kolejności' }))
    await waitFor(() => {
      expect(screen.queryByText('Nie udało się zmienić kolejności list.')).toBeNull()
    })
    expect(putRequests(requests)).toHaveLength(1)
  })
})
