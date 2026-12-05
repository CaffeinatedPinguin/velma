import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../../test/apiAdapter'
import type { ApiReply, ApiResponder } from '../../test/apiAdapter'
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

setUpTaskListsScreen()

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
    return base(request)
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
    return base(request)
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
    const requests = mockApi(taskListsResponder())
    renderApp(`/lists/${LIST_HOME.id}`)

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
  it('returns to Today on the next entry to its address after a first entry', async () => {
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
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/')
    })
  })
})
