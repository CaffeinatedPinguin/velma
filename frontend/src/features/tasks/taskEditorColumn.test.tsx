import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ApiRequest } from '../../test/apiAdapter'
import { mockApi } from '../../test/apiAdapter'
import {
  COLUMN_DOING,
  COLUMN_TODO,
  kanbanBoardResponder,
  kanbanColumnsPath,
} from '../../test/kanbanApi'
import { LIST_HOME, LIST_WORK } from '../../test/taskListsApi'
import { DEFAULT_DATASET, TASKS_PATH, tasksResponder } from '../../test/tasksApi'
import { EDIT_TASK, findPut, openEditor } from '../../test/tasksEditorApi'
import { setUpTaskScreens } from '../../test/tasksScreen'
import { renderApp } from '../../test/renderApp'
import { PHONE_WIDTH, viewport } from '../../test/viewport'

setUpTaskScreens()

function kanbanResponder() {
  return kanbanBoardResponder({ listId: LIST_WORK.id, tasks: DEFAULT_DATASET })
}

async function openCreateFromHeader(): Promise<void> {
  const header = await screen.findByRole('banner')
  fireEvent.click(within(header).getByRole('button', { name: 'Dodaj' }))
  fireEvent.click(await screen.findByRole('menuitem', { name: /Zadanie/ }))
  await screen.findByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })
}

function findPost(requests: readonly ApiRequest[]): ApiRequest | undefined {
  return requests.find((request) => request.method === 'POST' && request.url === TASKS_PATH)
}

describe('the column property of a kanban list', () => {
  it('starts on the open list and sends the chosen column with the new task', async () => {
    const requests = mockApi(kanbanResponder())
    renderApp(`/lists/${LIST_WORK.id}`)
    await screen.findByRole('heading', { level: 1, name: LIST_WORK.name })
    await openCreateFromHeader()

    expect(screen.getByRole('button', { name: `Lista: ${LIST_WORK.name}` })).toBeTruthy()
    fireEvent.click(await screen.findByRole('button', { name: 'Kolumna: brak' }))
    const dialog = await screen.findByRole('dialog', { name: 'Kolumna' })
    fireEvent.click(within(dialog).getByRole('combobox'))
    fireEvent.click(await screen.findByText(COLUMN_DOING.name))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Zamknij' }))

    fireEvent.change(screen.getByRole<HTMLInputElement>('textbox', { name: 'Tytuł' }), {
      target: { value: 'Karta' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Utwórz' }))
    await waitFor(() => {
      expect(findPost(requests)).toBeDefined()
    })
    expect(JSON.parse(String(findPost(requests)?.data))).toMatchObject({
      listId: LIST_WORK.id,
      kanbanColumnId: COLUMN_DOING.id,
    })
    expect(await screen.findByRole('button', { name: 'Karta' })).toBeTruthy()
  })
})

describe('the stored kanban column', () => {
  it('shows the stored column of an existing task', async () => {
    const task = { ...EDIT_TASK, kanbanColumnId: COLUMN_DOING.id }
    mockApi(
      kanbanBoardResponder({ listId: LIST_WORK.id, tasks: { tasks: [task], occurrences: [] } }),
    )
    renderApp(`/lists/${LIST_WORK.id}`)
    await screen.findByRole('heading', { level: 1, name: LIST_WORK.name })
    fireEvent.click(await screen.findByRole('button', { name: task.title }))

    expect(
      await screen.findByRole('button', { name: `Kolumna: ${COLUMN_DOING.name}` }),
    ).toBeTruthy()
  })
})

describe('the column of an edited task', () => {
  it('disappears while the draft list differs from the stored one', async () => {
    const page = { items: [COLUMN_TODO], page: 0, size: 1, totalElements: 1, totalPages: 1 }
    const task = { ...EDIT_TASK, kanbanColumnId: COLUMN_TODO.id }
    const base = kanbanBoardResponder({
      listId: LIST_WORK.id,
      tasks: { tasks: [task], occurrences: [] },
    })
    mockApi((request) => {
      if (request.method === 'GET' && request.url === kanbanColumnsPath(LIST_HOME.id)) {
        return { status: 200, data: page }
      }
      return base(request)
    })
    renderApp(`/lists/${LIST_WORK.id}`)
    await screen.findByRole('heading', { level: 1, name: LIST_WORK.name })
    fireEvent.click(await screen.findByRole('button', { name: task.title }))
    expect(await screen.findByRole('button', { name: `Kolumna: ${COLUMN_TODO.name}` })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: `Lista: ${LIST_WORK.name}` }))
    const dialog = await screen.findByRole('dialog', { name: 'Lista' })
    fireEvent.click(within(dialog).getByRole('combobox'))
    fireEvent.click(await screen.findByRole('option', { name: LIST_HOME.name }))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Zamknij' }))

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /Kolumna/ })).toBeNull()
    })
  })
})

describe('the column page of a list without kanban', () => {
  it('answers the contract page instead of an empty response', async () => {
    const request: ApiRequest = {
      method: 'GET',
      url: kanbanColumnsPath(LIST_WORK.id),
      xsrf: null,
      data: undefined,
      params: { page: 0, size: 100 },
    }
    const reply = await tasksResponder()(request)
    expect(reply.status).toBe(200)
    expect(reply.data).toMatchObject({ items: [], page: 0, totalPages: 1 })
  })
})

describe('the column property without a kanban list', () => {
  it('stays hidden when the list has no columns', async () => {
    mockApi(tasksResponder())
    renderApp('/today')
    await openCreateFromHeader()

    expect(await screen.findByRole('button', { name: 'Lista: Skrzynka' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Kolumna/ })).toBeNull()
  })
})

describe('the phone column sheet', () => {
  it('lists the columns directly and saves the chosen one', async () => {
    viewport(PHONE_WIDTH)
    const task = { ...EDIT_TASK, kanbanColumnId: COLUMN_TODO.id }
    const requests = await openEditor(
      kanbanBoardResponder({ listId: LIST_WORK.id, tasks: { tasks: [task], occurrences: [] } }),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Wszystkie właściwości' }))
    fireEvent.click(await screen.findByRole('button', { name: `Kolumna: ${COLUMN_TODO.name}` }))
    const sheet = await screen.findByRole('dialog', { name: 'Kolumna' })
    expect(within(sheet).queryByRole('combobox')).toBeNull()
    fireEvent.click(within(sheet).getByRole('radio', { name: COLUMN_DOING.name }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }))
    await waitFor(() => {
      expect(findPut(requests)).toBeDefined()
    })
    expect(JSON.parse(String(findPut(requests)?.data))).toMatchObject({
      kanbanColumnId: COLUMN_DOING.id,
    })
  })
})
