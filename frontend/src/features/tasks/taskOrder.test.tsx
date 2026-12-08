import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { TaskResponse } from '../../shared/api/generated/types'
import { mockApi } from '../../test/apiAdapter'
import type { ApiReply, ApiResponder } from '../../test/apiAdapter'
import { DragKey, pressDragKey, startKeyboardDrag, stubRowRects } from '../../test/taskListDrag'
import { internalFailure, LIST_WORK, taskListsResponder } from '../../test/taskListsApi'
import { TASK_TODAY, TASKS_PATH, TODAY, tasksResponder } from '../../test/tasksApi'
import type { TaskDataset } from '../../test/tasksApi'
import { renderApp } from '../../test/renderApp'
import { setUpTaskScreens } from '../../test/tasksScreen'
import { setPrecisePointer } from '../../test/viewport'
import { tasksByFilterQueryKey } from './api/tasks.queries'
import { TASK_LIST_ORDER } from './model'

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

function listResponder(
  overrides: Readonly<Record<string, ApiReply | Promise<ApiReply>>> = {},
): ApiResponder {
  const tasks = tasksResponder(DATASET, overrides)
  const lists = taskListsResponder()
  return (request) => (request.url.startsWith(TASKS_PATH) ? tasks(request) : lists(request))
}

function openCard(): HTMLElement {
  return screen.getByRole('region', { name: 'Otwarte' })
}

function rowLabels(): (string | null)[] {
  return within(openCard())
    .getAllByRole('checkbox')
    .map((box) => box.getAttribute('aria-label'))
}

async function openRowMenu(title: string): Promise<void> {
  fireEvent.click(await screen.findByRole('button', { name: `Akcje zadania „${title}”` }))
}

function positionRequests(requests: ReturnType<typeof mockApi>) {
  return requests.filter((request) => request.method === 'PUT')
}

describe('the row menu order', () => {
  it('moves a row to the neighbouring position with the exact body', async () => {
    const requests = mockApi(listResponder())
    renderApp(`/lists/${LIST_WORK.id}`)
    await screen.findByRole('region', { name: 'Otwarte' })

    await openRowMenu('Drugie')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Przenieś wyżej' }))

    await waitFor(() => {
      expect(positionRequests(requests)).toHaveLength(1)
    })
    expect(positionRequests(requests)[0]?.url).toBe(`${TASKS_PATH}/${SECOND.id}/position`)
    expect(JSON.parse(positionRequests(requests)[0]?.data as string)).toEqual({ targetPosition: 1 })
  })

  it('disables the moves of the edge rows but keeps their labels', async () => {
    mockApi(listResponder())
    renderApp(`/lists/${LIST_WORK.id}`)
    await screen.findByRole('region', { name: 'Otwarte' })

    await openRowMenu('Pierwsze')
    const up = await screen.findByRole('menuitem', { name: 'Przenieś wyżej' })
    expect(up.getAttribute('aria-disabled')).toBe('true')
    const down = screen.getByRole('menuitem', { name: 'Przenieś niżej' })
    expect(down.getAttribute('aria-disabled')).not.toBe('true')
  })
})

describe('a move in flight', () => {
  it('shows the new order while saving and blocks the next move', async () => {
    let release: (reply: ApiReply) => void = () => undefined
    const pending = new Promise<ApiReply>((resolve) => {
      release = resolve
    })
    const requests = mockApi(listResponder({ [`PUT ${TASKS_PATH}/${FIRST.id}/position`]: pending }))
    renderApp(`/lists/${LIST_WORK.id}`)
    await screen.findByRole('region', { name: 'Otwarte' })

    await openRowMenu('Pierwsze')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Przenieś niżej' }))

    await waitFor(() => {
      expect(rowLabels()).toEqual([
        'Oznacz jako ukończone: Drugie',
        'Oznacz jako ukończone: Pierwsze',
        'Oznacz jako ukończone: Trzecie',
      ])
    })
    await openRowMenu('Drugie')
    const blocked = await screen.findByRole('menuitem', { name: 'Przenieś wyżej' })
    expect(blocked.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(blocked)
    expect(positionRequests(requests)).toHaveLength(1)

    release({ status: 200, data: [] })
    await waitFor(() => {
      const up = screen.getByRole('menuitem', { name: 'Przenieś wyżej' })
      expect(up.getAttribute('aria-disabled')).not.toBe('true')
    })
  })
})

describe('a failed move', () => {
  it('puts the saved order back and retries the same intent', async () => {
    let release: (reply: ApiReply) => void = () => undefined
    const pending = new Promise<ApiReply>((resolve) => {
      release = resolve
    })
    const requests = mockApi(listResponder({ [`PUT ${TASKS_PATH}/${FIRST.id}/position`]: pending }))
    renderApp(`/lists/${LIST_WORK.id}`)
    await screen.findByRole('region', { name: 'Otwarte' })

    await openRowMenu('Pierwsze')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Przenieś niżej' }))
    await waitFor(() => {
      expect(rowLabels()[0]).toBe('Oznacz jako ukończone: Drugie')
    })

    release(internalFailure())
    expect(await screen.findByText('Nie udało się zmienić kolejności zadań.')).toBeTruthy()
    await waitFor(() => {
      expect(rowLabels()[0]).toBe('Oznacz jako ukończone: Pierwsze')
    })

    fireEvent.click(screen.getByRole('button', { name: 'Ponów zmianę kolejności' }))
    await waitFor(() => {
      expect(positionRequests(requests)).toHaveLength(2)
    })
    expect(JSON.parse(positionRequests(requests)[1]?.data as string)).toEqual({ targetPosition: 2 })
  })
})

const ORDER_ERROR = 'Nie udało się zmienić kolejności zadań.'

describe('dragging an open row', () => {
  it('moves it by the handle on a precise pointer', async () => {
    setPrecisePointer(true)
    const requests = mockApi(listResponder())
    renderApp(`/lists/${LIST_WORK.id}`)
    await screen.findByRole('region', { name: 'Otwarte' })
    stubRowRects()

    await startKeyboardDrag('Przeciągnij zadanie „Pierwsze”')
    await pressDragKey(DragKey.DOWN)
    expect(screen.getByText('Pierwsze').closest('li')?.hasAttribute('data-dragging')).toBe(true)
    await pressDragKey(DragKey.DROP)

    await waitFor(() => {
      expect(positionRequests(requests)).toHaveLength(1)
    })
    expect(JSON.parse(positionRequests(requests)[0]?.data as string)).toEqual({ targetPosition: 2 })
  })

  it('puts the saved order back when the drop fails', async () => {
    mockApi(listResponder({ [`PUT ${TASKS_PATH}/${FIRST.id}/position`]: internalFailure() }))
    renderApp(`/lists/${LIST_WORK.id}`)
    await screen.findByRole('region', { name: 'Otwarte' })
    stubRowRects()
    await startKeyboardDrag('Przeciągnij zadanie „Pierwsze”')
    await pressDragKey(DragKey.DOWN)
    await pressDragKey(DragKey.DROP)
    expect(await screen.findByText(ORDER_ERROR)).toBeTruthy()
    expect(rowLabels()[0]).toBe('Oznacz jako ukończone: Pierwsze')
  })
})

describe('a failed move of one row', () => {
  it('keeps its alert when another row moves', async () => {
    let attempts = 0
    const base = listResponder()
    mockApi((request) => {
      if (request.method === 'PUT' && request.url === `${TASKS_PATH}/${FIRST.id}/position`) {
        attempts += 1
        if (attempts === 1) {
          return internalFailure()
        }
      }
      return base(request)
    })
    renderApp(`/lists/${LIST_WORK.id}`)
    await screen.findByRole('region', { name: 'Otwarte' })

    await openRowMenu('Pierwsze')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Przenieś niżej' }))
    expect(await screen.findByText(ORDER_ERROR)).toBeTruthy()
    await waitFor(() => {
      expect(rowLabels()[0]).toBe('Oznacz jako ukończone: Pierwsze')
    })

    await openRowMenu('Trzecie')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Przenieś wyżej' }))
    await waitFor(() => {
      expect(rowLabels()).toEqual([
        'Oznacz jako ukończone: Pierwsze',
        'Oznacz jako ukończone: Trzecie',
        'Oznacz jako ukończone: Drugie',
      ])
    })
    expect(screen.getByText(ORDER_ERROR)).toBeTruthy()
  })
})

describe('a move and the deadline screens', () => {
  it('leaves a cached Today order alone while the new order is in flight', async () => {
    let release: (reply: ApiReply) => void = () => undefined
    const pending = new Promise<ApiReply>((resolve) => {
      release = resolve
    })
    const requests = mockApi(listResponder({ [`PUT ${TASKS_PATH}/${FIRST.id}/position`]: pending }))
    const { queryClient } = renderApp(`/lists/${LIST_WORK.id}`)
    await screen.findByRole('region', { name: 'Otwarte' })
    const todayKey = tasksByFilterQueryKey({ state: 'OPEN', dueFrom: TODAY, dueTo: TODAY })
    const listKey = tasksByFilterQueryKey({
      state: 'OPEN',
      sort: TASK_LIST_ORDER,
      listId: LIST_WORK.id,
    })
    queryClient.setQueryData(todayKey, [SECOND, FIRST, THIRD])

    await openRowMenu('Pierwsze')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Przenieś niżej' }))
    await waitFor(() => {
      expect(positionRequests(requests)).toHaveLength(1)
    })

    const ids = (key: ReturnType<typeof tasksByFilterQueryKey>): (string | undefined)[] =>
      queryClient.getQueryData<TaskResponse[]>(key)?.map((task) => task.id) ?? []
    expect(ids(listKey)).toEqual([SECOND.id, FIRST.id, THIRD.id])
    expect(ids(todayKey)).toEqual([SECOND.id, FIRST.id, THIRD.id])
    release({ status: 200, data: [] })
  })
})

describe('dragging an open row on touch', () => {
  it('makes the row body the activator, without a handle', async () => {
    setPrecisePointer(false)
    mockApi(listResponder())
    renderApp(`/lists/${LIST_WORK.id}`)
    await screen.findByRole('region', { name: 'Otwarte' })

    expect(screen.queryByRole('button', { name: 'Przeciągnij zadanie „Pierwsze”' })).toBeNull()
    const activator = screen.getByText('Pierwsze').closest('[aria-roledescription="sortable"]')
    expect(activator).not.toBeNull()
    expect(activator?.getAttribute('role')).toBe('button')
    expect(activator?.getAttribute('tabindex')).toBe('0')
  })

  it('keeps the order on the menu instead of the title keys on the touch path', async () => {
    setPrecisePointer(false)
    const requests = mockApi(listResponder())
    renderApp(`/lists/${LIST_WORK.id}`)
    await screen.findByRole('region', { name: 'Otwarte' })
    stubRowRects()
    const title = screen
      .getByText('Pierwsze')
      .closest<HTMLElement>('[aria-roledescription="sortable"]')
    if (title === null) {
      throw new Error('The row body is not the touch drag activator')
    }

    // Space is the title button's own key: it must open the editor, not lift the row.
    expect(fireEvent.keyDown(title, { code: DragKey.DROP })).toBe(true)
    expect(title.getAttribute('aria-pressed')).toBeNull()

    await openRowMenu('Pierwsze')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Przenieś niżej' }))
    await waitFor(() => {
      expect(positionRequests(requests)).toHaveLength(1)
    })
    expect(JSON.parse(positionRequests(requests)[0]?.data as string)).toEqual({ targetPosition: 2 })
  })
})
