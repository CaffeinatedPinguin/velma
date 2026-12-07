import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { mockApi } from '../../test/apiAdapter'
import type { ApiResponder } from '../../test/apiAdapter'
import { COLUMN_DOING, COLUMN_TODO, kanbanBoardResponder } from '../../test/kanbanApi'
import { renderApp } from '../../test/renderApp'
import { hasRequest, LIST_HOME, LIST_WORK, sentBody } from '../../test/taskListsApi'
import { setUpTaskListsScreen } from '../../test/taskListsScreen'
import { TASK_TODAY, TASKS_PATH } from '../../test/tasksApi'

setUpTaskListsScreen()

const BOARD_TASK = {
  ...TASK_TODAY,
  id: 'aaaa1111-1111-4111-8111-111111111111',
  title: 'Wysłać fakturę',
  listId: LIST_WORK.id,
  kanbanColumnId: COLUMN_TODO.id,
  kanbanPosition: 1,
}

const NEW_TASK_TITLE = 'Tytuł nowego zadania'

function board(): ApiResponder {
  return kanbanBoardResponder({
    listId: LIST_WORK.id,
    tasks: { tasks: [BOARD_TASK], occurrences: [] },
    columns: [COLUMN_TODO, COLUMN_DOING],
  })
}

function storageKey(listId: string): string {
  return `velma.tasks.listView.${listId}`
}

async function column(name: string): Promise<HTMLElement> {
  return screen.findByRole('region', { name: `Kolumna ${name}` })
}

function expectListScreen(): void {
  expect(screen.getByRole('textbox', { name: NEW_TASK_TITLE })).toBeTruthy()
  expect(screen.queryByRole('region', { name: 'Kolumna Do zrobienia' })).toBeNull()
}

beforeEach(() => {
  localStorage.clear()
})

describe('adding a task from a column', () => {
  it('reveals the title field only after the "+ Dodaj zadanie" button', async () => {
    const requests = mockApi(board())
    renderApp(`/lists/${LIST_WORK.id}?view=kanban`)
    const todo = await column('Do zrobienia')
    expect(within(todo).queryByRole('textbox')).toBeNull()

    fireEvent.click(within(todo).getByRole('button', { name: '+ Dodaj zadanie' }))
    const input = await within(todo).findByRole('textbox', {
      name: 'Tytuł nowego zadania w kolumnie „Do zrobienia”',
    })
    fireEvent.change(input, { target: { value: 'Nowe zadanie' } })
    const form = input.closest('form')
    if (form === null) {
      throw new Error('The add field is not in a form')
    }
    fireEvent.submit(form)

    await waitFor(() => {
      expect(hasRequest(requests, 'POST', TASKS_PATH)).toBe(true)
    })
    expect(sentBody(requests, 'POST')).toMatchObject({
      title: 'Nowe zadanie',
      listId: LIST_WORK.id,
      kanbanColumnId: COLUMN_TODO.id,
    })
    expect(await within(todo).findByText('Nowe zadanie')).toBeTruthy()
    expect(within(todo).queryByRole('textbox')).toBeNull()
  })
})

describe('the remembered list view', () => {
  it('opens the view stored for this list without a search parameter', async () => {
    localStorage.setItem(storageKey(LIST_WORK.id), JSON.stringify('kanban'))
    mockApi(board())
    renderApp(`/lists/${LIST_WORK.id}`)
    expect(await column('Do zrobienia')).toBeTruthy()
  })

  it('does not borrow the preference of another list', async () => {
    localStorage.setItem(storageKey(LIST_WORK.id), JSON.stringify('kanban'))
    mockApi(board())
    renderApp(`/lists/${LIST_HOME.id}`)
    expect(await screen.findByRole('textbox', { name: NEW_TASK_TITLE })).toBeTruthy()
    expectListScreen()
  })

  it('prefers the view named in the address', async () => {
    localStorage.setItem(storageKey(LIST_WORK.id), JSON.stringify('kanban'))
    mockApi(board())
    renderApp(`/lists/${LIST_WORK.id}?view=list`)
    expect(await screen.findByRole('textbox', { name: NEW_TASK_TITLE })).toBeTruthy()
    expectListScreen()
  })

  it('treats an unreadable stored value as the list view', async () => {
    localStorage.setItem(storageKey(LIST_WORK.id), 'not-a-view')
    mockApi(board())
    renderApp(`/lists/${LIST_WORK.id}`)
    expect(await screen.findByRole('textbox', { name: NEW_TASK_TITLE })).toBeTruthy()
    expectListScreen()
  })
})

describe('switching the remembered view', () => {
  it('stores the kanban switch and opens the board on the next visit', async () => {
    mockApi(board())
    renderApp(`/lists/${LIST_WORK.id}`)
    await screen.findByRole('textbox', { name: NEW_TASK_TITLE })

    fireEvent.click(screen.getByRole('radio', { name: 'Kanban' }))
    expect(await column('Do zrobienia')).toBeTruthy()
    expect(localStorage.getItem(storageKey(LIST_WORK.id))).toBe(JSON.stringify('kanban'))

    cleanup()
    renderApp(`/lists/${LIST_WORK.id}`)
    expect(await column('Do zrobienia')).toBeTruthy()
  })

  it('stores the list switch in the same list key', async () => {
    mockApi(board())
    renderApp(`/lists/${LIST_WORK.id}?view=kanban`)
    await column('Do zrobienia')

    fireEvent.click(screen.getByRole('radio', { name: 'Lista' }))
    await waitFor(() => {
      expect(localStorage.getItem(storageKey(LIST_WORK.id))).toBe(JSON.stringify('list'))
    })
  })
})
