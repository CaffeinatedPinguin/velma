import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../../test/apiAdapter'
import type { ApiReply, ApiResponder } from '../../test/apiAdapter'
import {
  FROZEN_NOW,
  TASK_RECURRING,
  TASK_TODAY,
  TASKS_PATH,
  TODAY,
  TOMORROW,
  tasksResponder,
} from '../../test/tasksApi'
import type { TaskDataset } from '../../test/tasksApi'
import { internalFailure, LIST_WORK, taskListsResponder } from '../../test/taskListsApi'
import { renderApp } from '../../test/renderApp'
import { setUpTaskScreens } from '../../test/tasksScreen'

setUpTaskScreens()

const EMPTY_DATASET: TaskDataset = { tasks: [], occurrences: [] }
const LIST_TASK = {
  ...TASK_TODAY,
  id: 'aaaa1111-1111-4111-8111-111111111111',
  title: 'Wysłać fakturę',
  listId: LIST_WORK.id,
}
const SERIES_TASK = {
  ...TASK_RECURRING,
  listId: LIST_WORK.id,
}
const COMPLETED_TASK = {
  ...TASK_TODAY,
  id: 'aaaa1111-1111-4111-8111-111111111112',
  title: 'Wysłana faktura',
  listId: LIST_WORK.id,
  completedAt: FROZEN_NOW,
}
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

interface TaskQueryParams {
  readonly state?: string
  readonly size?: number
  readonly inbox?: boolean
  readonly sort?: string
}

function listResponder(
  dataset: TaskDataset = EMPTY_DATASET,
  overrides: Readonly<Record<string, ApiReply | Promise<ApiReply>>> = {},
): ApiResponder {
  const tasks = tasksResponder(dataset, overrides)
  const lists = taskListsResponder()
  return (request) => (request.url.startsWith(TASKS_PATH) ? tasks(request) : lists(request))
}

describe('a failed completion on a list', () => {
  it('shows the message and retries the same row', async () => {
    let attempts = 0
    const base = listResponder({ tasks: [LIST_TASK], occurrences: [] })
    mockApi((request) => {
      if (request.method === 'POST' && request.url === `${TASKS_PATH}/${LIST_TASK.id}/complete`) {
        attempts += 1
        if (attempts === 1) {
          return internalFailure()
        }
      }
      return base(request)
    })
    renderApp(`/lists/${LIST_WORK.id}`)

    const open = await screen.findByRole('region', { name: 'Otwarte' })
    fireEvent.click(
      within(open).getByRole('checkbox', { name: 'Oznacz jako ukończone: Wysłać fakturę' }),
    )
    expect(await screen.findByText('Nie udało się zmienić zadania.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Ponów' }))

    await waitFor(() => {
      expect(screen.queryByText('Nie udało się zmienić zadania.')).toBeNull()
    })
    await waitFor(() => {
      expect(screen.queryByText('Wysłać fakturę')).toBeNull()
    })
  })
})

describe('a failed task delete', () => {
  it('keeps the dialog with the message and removes the row after the retry', async () => {
    let attempts = 0
    const base = listResponder({ tasks: [LIST_TASK], occurrences: [] })
    mockApi((request) => {
      if (request.method === 'DELETE' && request.url === `${TASKS_PATH}/${LIST_TASK.id}`) {
        attempts += 1
        if (attempts === 1) {
          return internalFailure()
        }
      }
      return base(request)
    })
    renderApp(`/lists/${LIST_WORK.id}`)

    const open = await screen.findByRole('region', { name: 'Otwarte' })
    fireEvent.click(within(open).getByRole('button', { name: 'Akcje zadania „Wysłać fakturę”' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Usuń' }))
    const dialog = await screen.findByRole('dialog', {
      name: 'Usunąć zadanie „Wysłać fakturę”?',
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Usuń' }))
    expect(await within(dialog).findByText('Nie udało się usunąć zadania.')).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Ponów' }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Usunąć zadanie „Wysłać fakturę”?' })).toBeNull()
    })
    await waitFor(() => {
      expect(screen.queryByText('Wysłać fakturę')).toBeNull()
    })
  })
})

describe('the row menu button', () => {
  it('keeps its name, explains itself on keyboard focus and opens the menu', async () => {
    mockApi(listResponder({ tasks: [LIST_TASK], occurrences: [] }))
    renderApp(`/lists/${LIST_WORK.id}`)

    const button = await screen.findByRole('button', { name: 'Akcje zadania „Wysłać fakturę”' })
    fireEvent.focus(button)
    const tooltip = await screen.findByRole('tooltip')
    expect(tooltip.textContent).toBe('Akcje zadania „Wysłać fakturę”')

    fireEvent.click(button)
    expect(await screen.findByRole('menuitem', { name: 'Usuń' })).toBeTruthy()
  })
})

describe('the collapsed completed section', () => {
  it('shows the count from one small page and the rows only after expanding', async () => {
    const requests = mockApi(listResponder({ tasks: [COMPLETED_TASK], occurrences: [] }))
    renderApp(`/lists/${LIST_WORK.id}`)

    const completed = await screen.findByRole('region', { name: 'Ukończone' })
    expect(await within(completed).findByText('1 zadanie')).toBeTruthy()
    expect(within(completed).queryByText('Wysłana faktura')).toBeNull()
    expect(
      requests.find(
        (request) =>
          request.method === 'GET' &&
          ((request.params ?? {}) as TaskQueryParams).state === 'COMPLETED' &&
          ((request.params ?? {}) as TaskQueryParams).size === 1,
      ),
    ).toBeTruthy()

    fireEvent.click(within(completed).getByRole('button', { name: 'Pokaż' }))
    expect(await within(completed).findByText('Wysłana faktura')).toBeTruthy()
  })
})

describe('the Inbox quick add', () => {
  it('uses the Inbox placeholder', async () => {
    mockApi(listResponder(EMPTY_DATASET))
    renderApp('/lists/inbox')

    expect(await screen.findByPlaceholderText('Dodaj zadanie do Skrzynki…')).toBeTruthy()
  })
})

describe('the repeat mark', () => {
  it('shows its text without a tooltip or a Tab stop', async () => {
    mockApi(listResponder({ tasks: [SERIES_TASK], occurrences: [] }))
    renderApp(`/lists/${LIST_WORK.id}`)

    const open = await screen.findByRole('region', { name: 'Otwarte' })
    const mark = within(open).getByText('Powtarza się: co tydzień')
    expect(mark.getAttribute('tabindex')).toBeNull()
    fireEvent.focus(mark)
    expect(screen.queryByRole('tooltip')).toBeNull()
  })
})

describe('the order of the open tasks', () => {
  it('keeps the manual order the server sends and asks for it', async () => {
    const requests = mockApi(
      listResponder({
        tasks: [THIRD, FIRST, SECOND],
        occurrences: [],
      }),
    )
    renderApp(`/lists/${LIST_WORK.id}`)

    const open = await screen.findByRole('region', { name: 'Otwarte' })
    await waitFor(() => {
      expect(within(open).getAllByRole('listitem')).toHaveLength(3)
    })
    expect(
      within(open)
        .getAllByRole('checkbox')
        .map((box) => box.getAttribute('aria-label')),
    ).toEqual([
      'Oznacz jako ukończone: Pierwsze',
      'Oznacz jako ukończone: Drugie',
      'Oznacz jako ukończone: Trzecie',
    ])
    const load = requests.find(
      (request) =>
        request.method === 'GET' &&
        request.url === TASKS_PATH &&
        (request.params as TaskQueryParams).state === 'OPEN',
    )
    expect((load?.params as TaskQueryParams).sort).toBe('position,asc')
  })
})

describe('the order of the Inbox tasks', () => {
  it('asks for the same manual order', async () => {
    const requests = mockApi(listResponder())
    renderApp('/lists/inbox')

    await screen.findByRole('heading', { level: 1, name: 'Skrzynka' })
    await waitFor(() => {
      const load = requests.find(
        (request) =>
          request.method === 'GET' &&
          request.url === TASKS_PATH &&
          (request.params as TaskQueryParams).inbox === true,
      )
      expect((load?.params as TaskQueryParams).sort).toBe('position,asc')
    })
  })
})

describe('a whole-day deadline of today on a list', () => {
  it('stays visible, because the list has no day heading', async () => {
    const dueToday = {
      ...TASK_TODAY,
      id: 'due-today',
      title: 'Cały dzień dziś',
      listId: LIST_WORK.id,
      startAt: null,
      startDate: TODAY,
      endDateExclusive: TOMORROW,
    }
    mockApi(listResponder({ tasks: [dueToday], occurrences: [] }))
    renderApp(`/lists/${LIST_WORK.id}`)

    const open = await screen.findByRole('region', { name: 'Otwarte' })
    expect(await within(open).findByText('Pon, 7 gru')).toBeTruthy()
  })
})
