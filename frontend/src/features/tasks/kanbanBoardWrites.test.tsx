import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../../test/apiAdapter'
import type { ApiReply, ApiRequest } from '../../test/apiAdapter'
import {
  COLUMN_DOING,
  COLUMN_TODO,
  kanbanBoardResponder,
  kanbanCardPath,
  kanbanColumnPositionPath,
} from '../../test/kanbanApi'
import { renderApp } from '../../test/renderApp'
import { internalFailure, LIST_WORK } from '../../test/taskListsApi'
import { setUpTaskListsScreen } from '../../test/taskListsScreen'
import { TASKS_PATH, TASK_TODAY } from '../../test/tasksApi'
import type { TaskDataset } from '../../test/tasksApi'

setUpTaskListsScreen()

const BOARD_TASK = {
  ...TASK_TODAY,
  id: 'aaaa1111-1111-4111-8111-111111111111',
  title: 'Wysłać fakturę',
  listId: LIST_WORK.id,
  kanbanColumnId: COLUMN_TODO.id,
  kanbanPosition: 1,
}
const DATASET: TaskDataset = { tasks: [BOARD_TASK], occurrences: [] }

function boardResponder() {
  return kanbanBoardResponder({
    listId: LIST_WORK.id,
    tasks: DATASET,
    columns: [COLUMN_TODO, COLUMN_DOING],
  })
}

function boardPath(): string {
  return `/lists/${LIST_WORK.id}?view=kanban`
}

async function column(name: string): Promise<HTMLElement> {
  return screen.findByRole('region', { name: `Kolumna ${name}` })
}

function openColumnMenu(region: HTMLElement, name: string): void {
  fireEvent.click(within(region).getByRole('button', { name: `Akcje kolumny „${name}”` }))
}

function openCardMenu(region: HTMLElement, title: string): void {
  fireEvent.click(within(region).getByRole('button', { name: `Akcje karty „${title}”` }))
}

function cardMoves(requests: readonly ApiRequest[]): ApiRequest[] {
  return requests.filter(
    (request) => request.method === 'PUT' && request.url === kanbanCardPath(BOARD_TASK.id),
  )
}

interface DeferredReply {
  readonly reply: Promise<ApiReply>
  readonly release: (reply: ApiReply) => void
}

function deferredReply(): DeferredReply {
  let release: (reply: ApiReply) => void = () => undefined
  const reply = new Promise<ApiReply>((resolve) => {
    release = resolve
  })

  return { reply, release }
}

async function failFirstMove(): Promise<{
  readonly requests: ApiRequest[]
  readonly attempts: { count: number }
}> {
  const base = boardResponder()
  const attempts = { count: 0 }
  const requests = mockApi((request) => {
    if (request.method === 'PUT' && request.url === kanbanCardPath(BOARD_TASK.id)) {
      attempts.count += 1
      if (attempts.count === 1) {
        return internalFailure()
      }
    }

    return base(request)
  })

  renderApp(boardPath())
  openCardMenu(await column('Do zrobienia'), 'Wysłać fakturę')
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Przenieś do „W toku”' }))
  expect(await screen.findByText('Nie udało się przenieść zadania.')).toBeTruthy()
  await waitFor(() => {
    const source = screen.getByRole('region', { name: 'Kolumna Do zrobienia' })

    expect(within(source).getByText('Wysłać fakturę')).toBeTruthy()
  })

  return { requests, attempts }
}

describe('a card move with the list counter cached', () => {
  it('still sends the request after switching from the list view', async () => {
    const requests = mockApi(boardResponder())
    const app = renderApp(`/lists/${LIST_WORK.id}`)

    expect(await screen.findByRole('heading', { name: 'Praca' })).toBeTruthy()
    // The count query stores a plain number under the same prefix as the lists.
    await waitFor(() => {
      const counts = app.queryClient
        .getQueryCache()
        .getAll()
        .filter((query) => query.queryKey[1] === 'count')

      expect(counts.some((query) => typeof query.state.data === 'number')).toBe(true)
    })

    fireEvent.click(screen.getByRole('radio', { name: 'Kanban' }))
    openCardMenu(await column('Do zrobienia'), 'Wysłać fakturę')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Przenieś do „W toku”' }))
    await waitFor(() => {
      expect(cardMoves(requests)).toHaveLength(1)
    })
  })
})

describe('a card move in flight', () => {
  it('blocks the next move from the card menu until the request settles', async () => {
    const gate = deferredReply()
    const base = boardResponder()
    const requests = mockApi((request) => {
      if (request.method === 'PUT' && request.url === kanbanCardPath(BOARD_TASK.id)) {
        return gate.reply
      }

      return base(request)
    })

    renderApp(boardPath())
    openCardMenu(await column('Do zrobienia'), 'Wysłać fakturę')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Przenieś do „W toku”' }))
    await waitFor(() => {
      const doing = screen.getByRole('region', { name: 'Kolumna W toku' })

      expect(within(doing).getByText('Wysłać fakturę')).toBeTruthy()
    })

    openCardMenu(await column('W toku'), 'Wysłać fakturę')
    const next = await screen.findByRole('menuitem', { name: 'Przenieś do „Do zrobienia”' })

    expect(next.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(next)
    expect(cardMoves(requests)).toHaveLength(1)

    gate.release({
      status: 200,
      data: { ...BOARD_TASK, kanbanColumnId: COLUMN_DOING.id, kanbanPosition: 1 },
    })
    await waitFor(() => {
      expect(screen.queryByText('Nie udało się przenieść zadania.')).toBeNull()
    })
  })
})

describe('a stale retry after a failed move', () => {
  it('clears the alert when the same card is moved again', async () => {
    const { requests } = await failFirstMove()

    openCardMenu(await column('Do zrobienia'), 'Wysłać fakturę')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Przenieś do „Bez kolumny”' }))
    await waitFor(() => {
      expect(screen.queryByText('Nie udało się przenieść zadania.')).toBeNull()
    })
    expect(cardMoves(requests)).toHaveLength(2)
  })

  it('clears the alert when the failed card leaves the board', async () => {
    await failFirstMove()
    openCardMenu(await column('Do zrobienia'), 'Wysłać fakturę')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Usuń' }))
    const dialog = await screen.findByRole('dialog', {
      name: 'Usunąć zadanie „Wysłać fakturę”?',
    })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Usuń' }))
    await waitFor(() => {
      expect(screen.queryByText('Nie udało się przenieść zadania.')).toBeNull()
    })
  })
})

describe('completing a card', () => {
  it('checks the card at once and offers a retry when the request fails', async () => {
    const gate = deferredReply()
    const base = boardResponder()

    mockApi((request) => {
      if (request.method === 'POST' && request.url === `${TASKS_PATH}/${BOARD_TASK.id}/complete`) {
        return gate.reply
      }

      return base(request)
    })
    renderApp(boardPath())
    const box = await screen.findByRole<HTMLInputElement>('checkbox', {
      name: 'Oznacz jako ukończone: Wysłać fakturę',
    })

    fireEvent.click(box)
    await waitFor(() => {
      expect(box.checked).toBe(true)
    })

    gate.release(internalFailure())
    expect(await screen.findByText('Nie udało się zmienić zadania.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Ponów' })).toBeTruthy()
  })
})

describe('reordering the columns', () => {
  it('shows a retry when the move fails and blocks the menu meanwhile', async () => {
    const gate = deferredReply()
    const base = boardResponder()
    const movePath = kanbanColumnPositionPath(LIST_WORK.id, COLUMN_DOING.id)
    const requests = mockApi((request) => {
      if (request.method === 'PUT' && request.url === movePath) {
        return gate.reply
      }

      return base(request)
    })

    renderApp(boardPath())
    openColumnMenu(await column('W toku'), 'W toku')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Przenieś w lewo' }))
    await waitFor(() => {
      expect(requests.filter((request) => request.url === movePath)).toHaveLength(1)
    })

    openColumnMenu(await column('W toku'), 'W toku')
    const left = await screen.findByRole('menuitem', { name: 'Przenieś w lewo' })

    expect(left.getAttribute('aria-disabled')).toBe('true')

    gate.release(internalFailure())
    expect(await screen.findByText('Nie udało się zmienić kolejności kolumn.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Ponów zmianę kolejności' }))
    await waitFor(() => {
      expect(requests.filter((request) => request.url === movePath)).toHaveLength(2)
    })
  })
})
