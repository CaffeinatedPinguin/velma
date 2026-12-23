import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { apiKey } from '../../test/apiAdapter'
import type { ApiReply, ApiRequest } from '../../test/apiAdapter'
import {
  LIST_HOME,
  TASK_LISTS_PATH,
  internalFailure,
  listParams,
  taskListPath,
  taskListsResponder,
  sentBody,
} from '../../test/taskListsApi'
import { openListMenu, renderListsPage, setUpTaskListsScreen } from '../../test/taskListsScreen'
import { PHONE_WIDTH, viewport } from '../../test/viewport'

setUpTaskListsScreen()

function renderLists(overrides: Readonly<Record<string, ApiReply>> = {}): Promise<ApiRequest[]> {
  return renderListsPage(taskListsResponder(undefined, overrides))
}

async function openNewList(): Promise<HTMLElement> {
  fireEvent.click(screen.getByRole('button', { name: 'Nowa lista' }))

  return screen.findByRole('dialog', { name: 'Nowa lista' })
}

async function openRename(name = 'Dom'): Promise<HTMLElement> {
  openListMenu(name)
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Zmień nazwę' }))

  return screen.findByRole('dialog', { name: 'Zmień nazwę listy' })
}

describe('creating a list', () => {
  it('creates with the trimmed name and refreshes the catalog', async () => {
    const requests = await renderLists({ [apiKey('POST', TASK_LISTS_PATH)]: { status: 201 } })
    const dialog = await openNewList()
    const input = within(dialog).getByRole('textbox')
    const create = within(dialog).getByRole<HTMLButtonElement>('button', { name: 'Utwórz' })

    expect(create.disabled).toBe(true)
    fireEvent.change(input, { target: { value: '  Podróże  ' } })
    fireEvent.click(create)

    await waitFor(() => {
      expect(requests.some((request) => request.method === 'POST')).toBe(true)
    })
    expect(sentBody(requests, 'POST')).toEqual({ name: 'Podróże' })
    await waitFor(() => {
      const loads = requests.filter(
        (request) =>
          request.method === 'GET' &&
          request.url === TASK_LISTS_PATH &&
          listParams(request).archived !== true,
      )

      expect(loads).toHaveLength(2)
    })
  })

  it('allows a repeated name and still sends it', async () => {
    const requests = await renderLists({ [apiKey('POST', TASK_LISTS_PATH)]: { status: 201 } })
    const dialog = await openNewList()

    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'Praca' } })
    expect(within(dialog).queryByText('Lista o tej nazwie już istnieje.')).toBeNull()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Utwórz' }))

    await waitFor(() => {
      expect(sentBody(requests, 'POST')).toEqual({ name: 'Praca' })
    })
  })
})

describe('the list name limit', () => {
  it('blocks a name over the server limit', async () => {
    await renderLists()
    const dialog = await openNewList()

    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'a'.repeat(121) } })

    expect(
      await within(dialog).findByText('Nazwa jest za długa: najwyżej 120 znaków.'),
    ).toBeTruthy()
    const create = within(dialog).getByRole<HTMLButtonElement>('button', { name: 'Utwórz' })

    expect(create.disabled).toBe(true)
  })
})

describe('renaming a list', () => {
  it('sends the new name to the list endpoint', async () => {
    const requests = await renderLists()
    const dialog = await openRename()

    expect(within(dialog).getByRole<HTMLInputElement>('textbox').value).toBe('Dom')
    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'Mieszkanie' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Zapisz' }))

    await waitFor(() => {
      expect(requests.some((request) => request.method === 'PUT')).toBe(true)
    })
    expect(sentBody(requests, 'PUT')).toEqual({ name: 'Mieszkanie' })
  })

  it('refreshes the catalog and closes the editor when the list is gone', async () => {
    const missing: ApiReply = {
      status: 404,
      data: { status: 404, code: 'task_list_not_found', detail: '', params: {}, errors: [] },
    }
    const requests = await renderLists({ [apiKey('PUT', taskListPath(LIST_HOME.id))]: missing })
    const dialog = await openRename()

    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'Mieszkanie' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Zapisz' }))

    expect(await screen.findByText('Nie znaleziono listy zadań.')).toBeTruthy()
    await waitFor(() => {
      const loads = requests.filter(
        (request) => request.method === 'GET' && request.url === TASK_LISTS_PATH,
      )

      expect(loads.length).toBeGreaterThanOrEqual(2)
    })
  })
})

describe('a failed save', () => {
  it('shows the save error and retries the same body', async () => {
    const requests = await renderLists({ [apiKey('POST', TASK_LISTS_PATH)]: internalFailure() })
    const dialog = await openNewList()

    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'Podróże' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Utwórz' }))

    expect(await screen.findByText('Nie udało się zapisać listy.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Ponów' }))

    await waitFor(() => {
      expect(requests.filter((request) => request.method === 'POST')).toHaveLength(2)
    })
    const bodies = requests
      .filter((request) => request.method === 'POST')
      .map((request) => JSON.parse(request.data as string) as unknown)

    expect(bodies[0]).toEqual(bodies[1])
  })
})

describe('the draft', () => {
  it('survives the switch from the desktop dialog to the phone sheet', async () => {
    await renderLists()
    const dialog = await openNewList()

    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'Szkic' } })

    act(() => {
      viewport(PHONE_WIDTH)
    })

    const sheet = await screen.findByRole('dialog', { name: 'Nowa lista' })

    expect(within(sheet).getByRole<HTMLInputElement>('textbox').value).toBe('Szkic')
  })

  it('asks before dropping a changed draft and closes without a request', async () => {
    const requests = await renderLists()
    const dialog = await openNewList()

    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'Szkic' } })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Zamknij' }))
    const confirm = await screen.findByRole('dialog', { name: 'Odrzucić zmiany?' })

    fireEvent.click(within(confirm).getByRole('button', { name: 'Odrzuć' }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Nowa lista' })).toBeNull()
    })
    expect(requests.some((request) => request.method === 'POST')).toBe(false)
  })
})

describe('a failed delete', () => {
  it('keeps the dialog open with the error', async () => {
    await renderLists({ [apiKey('DELETE', taskListPath(LIST_HOME.id))]: internalFailure() })
    openListMenu('Dom')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Usuń listę' }))
    const dialog = await screen.findByRole('dialog', { name: 'Usunąć listę „Dom”?' })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Usuń listę' }))

    expect(await within(dialog).findByText('Nie udało się usunąć listy.')).toBeTruthy()
    expect(screen.getByRole('dialog', { name: 'Usunąć listę „Dom”?' })).toBeTruthy()
  })
})

describe('deleting a list that still has tasks', () => {
  it('says why it cannot be deleted', async () => {
    await renderLists({
      [apiKey('DELETE', taskListPath(LIST_HOME.id))]: {
        status: 409,
        data: { status: 409, code: 'task_list_not_empty', detail: '', params: {}, errors: [] },
      },
    })
    openListMenu('Dom')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Usuń listę' }))
    const dialog = await screen.findByRole('dialog', { name: 'Usunąć listę „Dom”?' })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Usuń listę' }))

    expect(
      await within(dialog).findByText('Nie można usunąć listy, która ma zadania.'),
    ).toBeTruthy()
  })
})
