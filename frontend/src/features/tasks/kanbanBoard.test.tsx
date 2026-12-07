import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { apiKey, mockApi } from '../../test/apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from '../../test/apiAdapter'
import {
  COLUMN_DOING,
  COLUMN_TODO,
  kanbanBoardResponder,
  kanbanCardPath,
  kanbanColumnPath,
  kanbanColumnsPath,
} from '../../test/kanbanApi'
import { renderApp } from '../../test/renderApp'
import { hasRequest, LIST_WORK, sentBody } from '../../test/taskListsApi'
import { setUpTaskListsScreen } from '../../test/taskListsScreen'
import { TASK_TODAY } from '../../test/tasksApi'
import type { TaskDataset } from '../../test/tasksApi'
import { PHONE_WIDTH, viewport } from '../../test/viewport'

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

type Overrides = Readonly<Record<string, ApiReply | Promise<ApiReply>>>

function responder(overrides: Overrides = {}): ApiResponder {
  return kanbanBoardResponder({
    listId: LIST_WORK.id,
    tasks: DATASET,
    columns: [COLUMN_TODO, COLUMN_DOING],
    overrides,
  })
}

interface RenderedBoard {
  readonly requests: ApiRequest[]
  readonly router: ReturnType<typeof renderApp>['router']
}

function renderBoard(
  path = `/lists/${LIST_WORK.id}?view=kanban`,
  overrides: Overrides = {},
): RenderedBoard {
  const requests = mockApi(responder(overrides))
  const app = renderApp(path)
  return { requests, router: app.router }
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

describe('the List/Kanban switch', () => {
  it('moves between both views through the address', async () => {
    const { requests, router } = renderBoard(`/lists/${LIST_WORK.id}`)
    expect(await screen.findByRole('heading', { name: 'Praca' })).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Kolumna Do zrobienia' })).toBeNull()

    fireEvent.click(screen.getByRole('radio', { name: 'Kanban' }))
    expect(await column('Do zrobienia')).toBeTruthy()
    await waitFor(() => {
      expect(router.state.location.search).toEqual({ view: 'kanban' })
    })
    expect(hasRequest(requests, 'GET', kanbanColumnsPath(LIST_WORK.id))).toBe(true)

    fireEvent.click(screen.getByRole('radio', { name: 'Lista' }))
    await waitFor(() => {
      expect(router.state.location.search).toEqual({})
    })
    expect(screen.queryByRole('region', { name: 'Kolumna Do zrobienia' })).toBeNull()
  })

  it('opens the board from the view search parameter', async () => {
    renderBoard()
    expect(await column('Do zrobienia')).toBeTruthy()
    expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Kanban' }).checked).toBe(true)
  })
})

describe('the Inbox', () => {
  it('shows no List/Kanban switch', async () => {
    mockApi(responder())
    renderApp('/lists/inbox')
    expect(await screen.findByRole('heading', { level: 1, name: 'Skrzynka' })).toBeTruthy()
    expect(screen.queryByRole('radio', { name: 'Kanban' })).toBeNull()
    expect(screen.queryByRole('radio', { name: 'Lista' })).toBeNull()
  })
})

describe('adding and renaming a column', () => {
  it('adds a column with its name', async () => {
    const { requests } = renderBoard()
    await column('Do zrobienia')
    fireEvent.click(screen.getByRole('button', { name: '+ Dodaj kolumnę' }))
    const dialog = await screen.findByRole('dialog', { name: 'Dodaj kolumnę' })
    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'Zrobione' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Utwórz' }))
    await waitFor(() => {
      expect(hasRequest(requests, 'POST', kanbanColumnsPath(LIST_WORK.id))).toBe(true)
    })
    expect(sentBody(requests, 'POST')).toEqual({ name: 'Zrobione' })
    expect(await column('Zrobione')).toBeTruthy()
  })

  it('renames a column', async () => {
    const { requests } = renderBoard()
    const todo = await column('Do zrobienia')
    openColumnMenu(todo, 'Do zrobienia')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Zmień nazwę' }))
    const dialog = await screen.findByRole('dialog', { name: 'Zmień nazwę kolumny „Do zrobienia”' })
    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'Następne' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Zapisz' }))
    const renamePath = kanbanColumnPath(LIST_WORK.id, COLUMN_TODO.id)
    await waitFor(() => {
      expect(hasRequest(requests, 'PUT', renamePath)).toBe(true)
    })
    expect(sentBody(requests, 'PUT')).toEqual({ name: 'Następne' })
    expect(await column('Następne')).toBeTruthy()
  })
})

describe('deleting a column', () => {
  it('deletes a column and moves its tasks to "Bez kolumny"', async () => {
    const { requests } = renderBoard()
    openColumnMenu(await column('Do zrobienia'), 'Do zrobienia')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Usuń kolumnę' }))
    const dialog = await screen.findByRole('dialog', { name: 'Usunąć kolumnę „Do zrobienia”?' })
    expect(within(dialog).getByText('Zadania z tej kolumny trafią do „Bez kolumny”.')).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Usuń kolumnę' }))
    const deletePath = kanbanColumnPath(LIST_WORK.id, COLUMN_TODO.id)
    await waitFor(() => {
      expect(hasRequest(requests, 'DELETE', deletePath)).toBe(true)
    })
    await waitFor(() => {
      expect(screen.queryByRole('region', { name: 'Kolumna Do zrobienia' })).toBeNull()
    })
    const noColumn = await column('Bez kolumny')
    expect(within(noColumn).getByText('Wysłać fakturę')).toBeTruthy()
  })
})

describe('a card move from the menu', () => {
  it('sends the chosen column and position', async () => {
    const { requests } = renderBoard()
    openCardMenu(await column('Do zrobienia'), 'Wysłać fakturę')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Przenieś do „W toku”' }))
    await waitFor(() => {
      expect(hasRequest(requests, 'PUT', kanbanCardPath(BOARD_TASK.id))).toBe(true)
    })
    const move = requests.find(
      (request) => request.method === 'PUT' && request.url === kanbanCardPath(BOARD_TASK.id),
    )
    expect(JSON.parse(move?.data as string)).toEqual({
      kanbanColumnId: COLUMN_DOING.id,
      targetPosition: 1,
    })
    const doing = await column('W toku')
    expect(within(doing).getByText('Wysłać fakturę')).toBeTruthy()
  })
})

describe('a failed card move', () => {
  it('puts the card back and offers a retry when the server fails', async () => {
    const failure: ApiReply = {
      status: 500,
      data: { status: 500, code: 'internal_error', detail: '', params: {}, errors: [] },
    }
    const { requests } = renderBoard(`/lists/${LIST_WORK.id}?view=kanban`, {
      [apiKey('PUT', kanbanCardPath(BOARD_TASK.id))]: failure,
    })
    openCardMenu(await column('Do zrobienia'), 'Wysłać fakturę')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Przenieś do „W toku”' }))
    expect(await screen.findByText('Nie udało się przenieść zadania.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Ponów przeniesienie' })).toBeTruthy()
    await waitFor(() => {
      const source = screen.getByRole('region', { name: 'Kolumna Do zrobienia' })
      expect(within(source).getByText('Wysłać fakturę')).toBeTruthy()
    })
    const doing = screen.getByRole('region', { name: 'Kolumna W toku' })
    expect(within(doing).queryByText('Wysłać fakturę')).toBeNull()
    const movePath = kanbanCardPath(BOARD_TASK.id)
    const moveRequests = requests.filter((request) => request.url === movePath)
    expect(moveRequests).toHaveLength(1)
  })
})

describe('the phone board', () => {
  it('previews columns without dragging or moving cards', async () => {
    viewport(PHONE_WIDTH)
    renderBoard()
    expect(await screen.findByRole('button', { name: 'Do zrobienia · 1' })).toBeTruthy()
    expect(screen.getByText('Wysłać fakturę')).toBeTruthy()
    expect(screen.queryByRole('button', { name: '+ Dodaj kolumnę' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Akcje karty „Wysłać fakturę”' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Akcje kolumny „Do zrobienia”' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Przeciągnij kartę „Wysłać fakturę”' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'W toku · 0' }))
    expect(await screen.findByText('Brak zadań w tej kolumnie.')).toBeTruthy()
  })
})
