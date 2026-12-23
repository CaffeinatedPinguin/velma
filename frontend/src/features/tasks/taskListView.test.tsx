import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../../test/apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from '../../test/apiAdapter'
import {
  LIST_HOME,
  LIST_WORK,
  TASK_LISTS_PATH,
  hasRequest,
  listParams,
  taskListPage,
  taskListPath,
  taskListsResponder,
} from '../../test/taskListsApi'
import { openListMenu, setUpTaskListsScreen } from '../../test/taskListsScreen'
import { renderApp } from '../../test/renderApp'
import { TASK_RECURRING, TASK_TODAY, TASKS_PATH, tasksResponder } from '../../test/tasksApi'
import type { TaskDataset } from '../../test/tasksApi'

setUpTaskListsScreen()

const EMPTY_DATASET: TaskDataset = { tasks: [], occurrences: [] }
const LIST_TASK = {
  ...TASK_TODAY,
  id: 'aaaa1111-1111-4111-8111-111111111111',
  title: 'Wysłać fakturę',
  listId: LIST_WORK.id,
}
const OTHER_TASK = {
  ...TASK_TODAY,
  id: 'bbbb2222-2222-4222-8222-222222222222',
  title: 'Zadanie z innej listy',
  listId: LIST_HOME.id,
}
const INBOX_TASK = {
  ...TASK_TODAY,
  id: 'cccc3333-3333-4333-8333-333333333333',
  title: 'Kupić mleko',
  listId: null,
}
const SERIES_TASK = {
  ...TASK_RECURRING,
  title: 'Kopia zapasowa',
  listId: LIST_WORK.id,
}

const listViewResponder = (
  dataset: TaskDataset = EMPTY_DATASET,
  overrides: Readonly<Record<string, ApiReply | Promise<ApiReply>>> = {},
): ApiResponder => {
  const tasks = tasksResponder(dataset, overrides)
  const lists = taskListsResponder()

  return (request) => (request.url.startsWith(TASKS_PATH) ? tasks(request) : lists(request))
}

function withTasks(responder: ApiResponder): ApiResponder {
  const tasks = tasksResponder(EMPTY_DATASET)

  return (request) => (request.url.startsWith(TASKS_PATH) ? tasks(request) : responder(request))
}

function renderList(path: string, responder: ApiResponder = listViewResponder()): ApiRequest[] {
  const requests = mockApi(responder)

  renderApp(path)

  return requests
}

function card(): HTMLElement {
  return screen.getByRole('region', { name: 'Listy' })
}

function renameResponder(): ApiResponder {
  let name = 'Dom'
  const base = taskListsResponder()

  return (request) => {
    if (request.method === 'PUT' && request.url === taskListPath(LIST_HOME.id)) {
      name = (JSON.parse(request.data as string) as { name: string }).name

      return { status: 200, data: { ...LIST_HOME, name } }
    }

    if (request.method === 'GET' && request.url === taskListPath(LIST_HOME.id)) {
      return { status: 200, data: { ...LIST_HOME, name } }
    }

    if (
      request.method === 'GET' &&
      request.url === TASK_LISTS_PATH &&
      listParams(request).archived !== true
    ) {
      return { status: 200, data: taskListPage([LIST_WORK, { ...LIST_HOME, name }]) }
    }

    return withTasks(base)(request)
  }
}

function deleteResponder(): ApiResponder {
  let deleted = false
  const missing: ApiReply = {
    status: 404,
    data: { status: 404, code: 'task_list_not_found', detail: '', params: {}, errors: [] },
  }
  const base = taskListsResponder()

  return (request) => {
    if (request.method === 'DELETE' && request.url === taskListPath(LIST_HOME.id)) {
      deleted = true

      return { status: 204 }
    }

    if (request.method === 'GET' && request.url === taskListPath(LIST_HOME.id)) {
      return deleted ? missing : { status: 200, data: LIST_HOME }
    }

    if (
      request.method === 'GET' &&
      request.url === TASK_LISTS_PATH &&
      listParams(request).archived !== true
    ) {
      return { status: 200, data: taskListPage(deleted ? [LIST_WORK] : [LIST_WORK, LIST_HOME]) }
    }

    return withTasks(base)(request)
  }
}

async function renameDomTo(name: string): Promise<void> {
  openListMenu('Dom')
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Zmień nazwę' }))
  const dialog = await screen.findByRole('dialog', { name: 'Zmień nazwę listy' })

  fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: name } })
  fireEvent.click(within(dialog).getByRole('button', { name: 'Zapisz' }))
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: 'Zmień nazwę listy' })).toBeNull()
  })
}

describe('the list view query', () => {
  it('loads one list from the shared query options with one request', async () => {
    const requests = renderList(`/lists/${LIST_HOME.id}`)

    expect(await screen.findByRole('heading', { name: 'Dom' })).toBeTruthy()
    expect(
      requests.filter(
        (request) => request.method === 'GET' && request.url === taskListPath(LIST_HOME.id),
      ),
    ).toHaveLength(1)
  })

  it('shows a rename made elsewhere after a first entry to the detail', async () => {
    mockApi(renameResponder())
    const { router } = renderApp('/lists')

    await screen.findAllByText('Praca')

    await act(async () => {
      await router.navigate({ to: '/lists/$listId', params: { listId: LIST_HOME.id } })
    })
    expect(screen.getByRole('heading', { name: 'Dom' })).toBeTruthy()

    await act(async () => {
      await router.navigate({ to: '/lists' })
    })
    await screen.findAllByText('Praca')

    await renameDomTo('Mieszkanie')
    await act(async () => {
      await router.navigate({ to: '/lists/$listId', params: { listId: LIST_HOME.id } })
    })
    expect(screen.getByRole('heading', { name: 'Mieszkanie' })).toBeTruthy()
  })
})

describe('a list deleted elsewhere', () => {
  it('shows not-found on the next entry to its address after a first entry', async () => {
    const requests = mockApi(deleteResponder())
    const { router } = renderApp('/lists')

    await screen.findAllByText('Praca')

    await act(async () => {
      await router.navigate({ to: '/lists/$listId', params: { listId: LIST_HOME.id } })
    })
    expect(screen.getByRole('heading', { name: 'Dom' })).toBeTruthy()

    await act(async () => {
      await router.navigate({ to: '/lists' })
    })
    await screen.findAllByText('Praca')

    openListMenu('Dom')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Usuń listę' }))
    const dialog = await screen.findByRole('dialog', { name: 'Usunąć listę „Dom”?' })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Usuń listę' }))
    await waitFor(() => {
      expect(hasRequest(requests, 'DELETE', taskListPath(LIST_HOME.id))).toBe(true)
    })
    await waitFor(() => {
      expect(within(card()).queryByText('Dom')).toBeNull()
    })

    await act(async () => {
      await router.navigate({ to: '/lists/$listId', params: { listId: LIST_HOME.id } })
    })
    expect(await screen.findByRole('heading', { name: 'Nie znaleziono' })).toBeTruthy()
  })
})

describe('the tasks of a list', () => {
  it('shows the open tasks of the list and not those of another list', async () => {
    renderList(
      `/lists/${LIST_WORK.id}`,
      listViewResponder({ tasks: [LIST_TASK, OTHER_TASK], occurrences: [] }),
    )

    const open = await screen.findByRole('region', { name: 'Otwarte' })

    expect(within(open).getByText('Wysłać fakturę')).toBeTruthy()
    expect(within(open).queryByText('Zadanie z innej listy')).toBeNull()
    expect(screen.getAllByText('1 zadanie')).toHaveLength(2)
  })

  it('shows the inbox tasks and not the tasks of a list', async () => {
    renderList(
      '/lists/inbox',
      listViewResponder({ tasks: [INBOX_TASK, LIST_TASK], occurrences: [] }),
    )

    expect(await screen.findByRole('heading', { level: 1, name: 'Skrzynka' })).toBeTruthy()
    const open = await screen.findByRole('region', { name: 'Otwarte' })

    expect(within(open).getByText('Kupić mleko')).toBeTruthy()
    expect(within(open).queryByText('Wysłać fakturę')).toBeNull()
  })

  it('shows a repeating series with its mark and without a completion box', async () => {
    renderList(
      `/lists/${LIST_WORK.id}`,
      listViewResponder({ tasks: [SERIES_TASK], occurrences: [] }),
    )

    const open = await screen.findByRole('region', { name: 'Otwarte' })

    expect(within(open).getByText('Kopia zapasowa')).toBeTruthy()
    expect(within(open).getByText('Powtarza się: co tydzień')).toBeTruthy()
    expect(within(open).queryByRole('checkbox')).toBeNull()
  })
})

describe('a completion on the list', () => {
  it('moves the task into the collapsed completed section', async () => {
    const requests = renderList(
      `/lists/${LIST_WORK.id}`,
      listViewResponder({ tasks: [LIST_TASK], occurrences: [] }),
    )

    const open = await screen.findByRole('region', { name: 'Otwarte' })

    fireEvent.click(
      within(open).getByRole('checkbox', { name: 'Oznacz jako ukończone: Wysłać fakturę' }),
    )
    await waitFor(() => {
      expect(requests.some((request) => request.method === 'POST')).toBe(true)
    })
    await waitFor(() => {
      expect(screen.queryByText('Wysłać fakturę')).toBeNull()
    })
    expect(await screen.findByText('Brak otwartych zadań')).toBeTruthy()
    expect(screen.queryByText('Ta lista jest pusta')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /^Ukończone/ }))
    const completed = await screen.findByRole('region', { name: 'Ukończone' })

    expect(await within(completed).findByText('Wysłać fakturę')).toBeTruthy()
    expect(within(completed).getByRole('checkbox', { name: 'Wznów: Wysłać fakturę' })).toBeTruthy()
  })
})

describe('the quick add of a list', () => {
  it('adds the task to the list without a date and shows it', async () => {
    const requests = renderList(`/lists/${LIST_WORK.id}`)
    const input = await screen.findByRole('textbox', { name: 'Tytuł nowego zadania' })

    fireEvent.change(input, { target: { value: 'Nowe zadanie' } })
    const form = input.closest('form')

    if (form === null) {
      throw new Error('The quick add field is not in a form')
    }

    fireEvent.submit(form)

    await waitFor(() => {
      expect(requests.some((request) => request.method === 'POST')).toBe(true)
    })
    const post = requests.find((request) => request.method === 'POST')

    expect(JSON.parse(post?.data as string)).toEqual({
      title: 'Nowe zadanie',
      listId: LIST_WORK.id,
    })
    expect(await screen.findByText('Nowe zadanie')).toBeTruthy()
  })
})

describe('an empty list', () => {
  it('shows the empty state of the mockup', async () => {
    renderList(`/lists/${LIST_WORK.id}`)

    expect(await screen.findByText('Ta lista jest pusta')).toBeTruthy()
    expect(screen.getByText('Dodaj pierwsze zadanie, aby zacząć.')).toBeTruthy()
    expect(screen.queryByText('Brak otwartych zadań')).toBeNull()
  })
})
