import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { mockApi, restoreApi } from '../../../test/apiAdapter'
import type { ApiRequest } from '../../../test/apiAdapter'
import {
  createNotesApi,
  jsonBody,
  NOTE_1_ID,
  NOTE_LIST_HOME_ID,
  NOTE_LIST_WORK_ID,
  NOTE_LISTS_PATH,
  NOTES_PATH,
} from '../../../test/notesApi'
import { renderApp } from '../../../test/renderApp'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../../test/viewport'
import { findNoteEditor } from '../../../test/noteEditor'

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
  viewport(DESKTOP_WIDTH)
})

function card(): HTMLElement {
  return screen.getByRole('region', { name: 'Listy' })
}

function rowNames(): string[] {
  return within(card())
    .getAllByRole('listitem')
    .map((row) => row.querySelector('span')?.textContent ?? '')
}

function listRequests(requests: readonly ApiRequest[], listId: string): ApiRequest[] {
  return requests.filter((request) => {
    const params = (request.params ?? {}) as Record<string, unknown>

    return request.method === 'GET' && request.url === NOTES_PATH && params.listId === listId
  })
}

interface ManagerHandle {
  readonly requests: ApiRequest[]
  readonly api: ReturnType<typeof createNotesApi>
}

async function renderManager(): Promise<ManagerHandle> {
  const api = createNotesApi()
  const requests = mockApi(api.respond)

  renderApp('/notes/lists')
  await screen.findByRole('heading', { level: 1, name: 'Moje listy' })
  await within(card()).findByText('Praca')

  return { requests, api }
}

function openListMenu(name: string): void {
  fireEvent.click(screen.getByRole('button', { name: `Akcje listy „${name}”` }))
}

describe('the note list manager', () => {
  it('shows the Inbox first and the own lists in their positions', async () => {
    await renderManager()
    expect(rowNames()).toEqual(['Skrzynka', 'Praca', 'Dom'])
    const inbox = within(card()).getByText('Skrzynka').closest('li')

    expect(inbox?.querySelector('button')).toBeNull()
    expect(screen.getByRole('button', { name: 'Akcje listy „Dom”' })).toBeTruthy()
  })

  it('refuses to delete a list that still has notes', async () => {
    await renderManager()
    openListMenu('Praca')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Usuń listę' }))
    const dialog = await screen.findByRole('dialog', { name: 'Usunąć listę „Praca”?' })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Usuń listę' }))
    expect(
      await within(dialog).findByText('Nie można usunąć listy, która ma notatki.'),
    ).toBeTruthy()
    expect(within(card()).getByText('Praca')).toBeTruthy()
  })
})

describe('reordering a note list', () => {
  it('reorders a list with the menu and sends the neighbour position', async () => {
    const { requests } = await renderManager()

    openListMenu('Dom')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Przenieś wyżej' }))
    await waitFor(() => {
      expect(
        requests.some(
          (request) =>
            request.method === 'PUT' &&
            request.url === `${NOTE_LISTS_PATH}/${NOTE_LIST_HOME_ID}/position`,
        ),
      ).toBe(true)
    })
    const put = requests.find((request) => request.method === 'PUT')

    expect(jsonBody(put)).toEqual({ targetPosition: 1 })
    await waitFor(() => {
      expect(rowNames()).toEqual(['Skrzynka', 'Dom', 'Praca'])
    })
  })
})

describe('editing note lists', () => {
  it('creates and renames a list from the dialogs', async () => {
    const { requests } = await renderManager()

    fireEvent.click(screen.getByRole('button', { name: 'Nowa lista' }))
    const createDialog = await screen.findByRole('dialog', { name: 'Nowa lista' })

    fireEvent.change(within(createDialog).getByRole('textbox'), {
      target: { value: '  Podróże  ' },
    })
    fireEvent.click(within(createDialog).getByRole('button', { name: 'Utwórz' }))
    await waitFor(() => {
      expect(sentBody(requests, 'POST')).toEqual({ name: 'Podróże' })
    })
    openListMenu('Dom')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Zmień nazwę' }))
    const renameDialog = await screen.findByRole('dialog', { name: 'Zmień nazwę listy' })

    fireEvent.change(within(renameDialog).getByRole('textbox'), { target: { value: 'Mieszkanie' } })
    fireEvent.click(within(renameDialog).getByRole('button', { name: 'Zapisz' }))
    await waitFor(() => {
      expect(
        requests.some(
          (request) =>
            request.method === 'PUT' && request.url === `${NOTE_LISTS_PATH}/${NOTE_LIST_HOME_ID}`,
        ),
      ).toBe(true)
    })
  })
})

describe('the phone note list menu', () => {
  it('opens the phone actions sheet with disabled edge moves', async () => {
    viewport(PHONE_WIDTH)
    await renderManager()
    openListMenu('Praca')
    const sheet = await screen.findByRole('dialog', { name: 'Praca' })
    const moveUp = within(sheet).getByRole<HTMLButtonElement>('button', { name: 'Przenieś wyżej' })

    expect(moveUp.disabled).toBe(true)
    expect(within(sheet).getByRole('button', { name: 'Przenieś niżej' })).toBeTruthy()
    expect(within(sheet).getByRole('button', { name: 'Zmień nazwę' })).toBeTruthy()
  })
})

function sentBody(requests: readonly ApiRequest[], method: string): unknown {
  const request = requests.find((candidate) => candidate.method === method)

  if (request === undefined) {
    throw new Error(`Missing ${method} request`)
  }

  return jsonBody(request)
}

async function openMoveDialog(title: string): Promise<HTMLElement> {
  fireEvent.click(await screen.findByText(title))
  await findNoteEditor(title)
  const menus = screen.getAllByRole('button', { name: `Akcje notatki „${title}”` })
  const menu = menus[menus.length - 1]

  if (menu !== undefined) {
    fireEvent.click(menu)
  }

  fireEvent.click(await screen.findByRole('menuitem', { name: 'Przenieś do…' }))

  return screen.findByRole('dialog', { name: 'Przenieś notatkę' })
}

function detailRequests(requests: readonly ApiRequest[]): ApiRequest[] {
  return requests.filter(
    (request) => request.method === 'GET' && request.url === `${NOTES_PATH}/${NOTE_1_ID}`,
  )
}

describe('moving a note', () => {
  it('moves a note to the Inbox and refreshes source, target, details and counts', async () => {
    const requests = mockApi(createNotesApi().respond)

    renderApp(`/notes/${NOTE_LIST_WORK_ID}`)
    await screen.findByRole('heading', { level: 1, name: 'Praca' })
    fireEvent.click(screen.getByRole('link', { name: 'Dom' }))
    await screen.findByRole('heading', { level: 1, name: 'Dom' })
    fireEvent.click(screen.getByRole('link', { name: 'Praca' }))
    await screen.findByRole('heading', { level: 1, name: 'Praca' })
    const dialog = await openMoveDialog('Plan na kwartał')

    fireEvent.click(within(dialog).getByRole('button', { name: 'Skrzynka' }))
    const moveUrl = `${NOTES_PATH}/${NOTE_1_ID}/list`

    await waitFor(() => {
      expect(requests.some((request) => request.method === 'PUT' && request.url === moveUrl)).toBe(
        true,
      )
    })
    const put = requests.find((request) => request.method === 'PUT' && request.url === moveUrl)

    expect(jsonBody(put)).toEqual({ listId: null })
    await waitFor(() => {
      expect(listRequests(requests, NOTE_LIST_WORK_ID).length).toBeGreaterThanOrEqual(2)
      expect(listRequests(requests, NOTE_LIST_HOME_ID).length).toBeGreaterThanOrEqual(2)
      expect(detailRequests(requests).length).toBeGreaterThanOrEqual(2)
    })
  })
})

describe('choosing a list for a new note', () => {
  it('selects another list in the create editor', async () => {
    const requests = mockApi(createNotesApi().respond)

    renderApp('/notes')
    await screen.findByRole('heading', { level: 1, name: 'Wszystkie notatki' })
    const header = await screen.findByRole('banner')

    fireEvent.click(within(header).getByRole('button', { name: 'Dodaj' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: /Nowa notatka/ }))
    fireEvent.change(await screen.findByRole('textbox', { name: 'Treść' }), {
      target: { value: 'Notatka z wyborem listy' },
    })
    fireEvent.click(screen.getByRole('button', { name: /^Lista:/ }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Dom' }))
    fireEvent.click(screen.getByRole('button', { name: 'Utwórz notatkę' }))
    await waitFor(() => {
      expect(
        requests.some((request) => request.method === 'POST' && request.url === NOTES_PATH),
      ).toBe(true)
    })
    const post = requests.find((request) => request.method === 'POST' && request.url === NOTES_PATH)

    expect(jsonBody(post)).toEqual({
      title: null,
      content: 'Notatka z wyborem listy',
      tagIds: [],
      listId: NOTE_LIST_HOME_ID,
    })
  })
})
