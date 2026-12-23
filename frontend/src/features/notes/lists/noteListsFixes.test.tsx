import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { mockApi, restoreApi } from '../../../test/apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from '../../../test/apiAdapter'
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
import { DESKTOP_WIDTH, viewport } from '../../../test/viewport'
import { findNoteEditor } from '../../../test/noteEditor'

const MISSING_NOTE_LIST_ID = '99999999-9999-4999-8999-999999999999'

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

function openListMenu(name: string): void {
  fireEvent.click(screen.getByRole('button', { name: `Akcje listy „${name}”` }))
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

function errorReply(status: number, code: string): ApiReply {
  return { status, data: { status, code, detail: '', params: {}, errors: [] } }
}

function withOverride(
  base: ApiResponder,
  override: (request: ApiRequest) => ApiReply | null,
): ApiResponder {
  return (request) => override(request) ?? base(request)
}

describe('creating from the list manager', () => {
  it('defaults the note to the Inbox instead of the lists segment', async () => {
    const requests = mockApi(createNotesApi().respond)

    renderApp('/notes/lists')
    await screen.findByRole('heading', { level: 1, name: 'Moje listy' })
    const header = await screen.findByRole('banner')

    fireEvent.click(within(header).getByRole('button', { name: 'Dodaj' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: /Nowa notatka/ }))
    fireEvent.change(await screen.findByRole('textbox', { name: 'Treść' }), {
      target: { value: 'Notatka z ekranu list' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Utwórz notatkę' }))
    await waitFor(() => {
      expect(
        requests.some((request) => request.method === 'POST' && request.url === NOTES_PATH),
      ).toBe(true)
    })
    const post = requests.find((request) => request.method === 'POST' && request.url === NOTES_PATH)

    expect(jsonBody(post).listId).toBeNull()
  })
})

describe('a missing note list address', () => {
  it('shows the not-found state', async () => {
    const requests = mockApi(createNotesApi().respond)

    renderApp(`/notes/${MISSING_NOTE_LIST_ID}`)
    expect(await screen.findByRole('heading', { level: 1, name: 'Nie znaleziono' })).toBeTruthy()
    expect(requests.some((request) => request.url === NOTES_PATH)).toBe(false)
  })
})

describe('deleting the active note list', () => {
  it('leaves its address for All notes', async () => {
    mockApi(createNotesApi().respond)
    renderApp(`/notes/${NOTE_LIST_HOME_ID}`)
    await screen.findByRole('heading', { level: 1, name: 'Dom' })
    fireEvent.click(screen.getByRole('link', { name: 'Moje listy' }))
    await screen.findByRole('heading', { level: 1, name: 'Moje listy' })
    openListMenu('Dom')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Usuń listę' }))
    const dialog = await screen.findByRole('dialog', { name: 'Usunąć listę „Dom”?' })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Usuń listę' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Wszystkie notatki' })).toBeTruthy()
  })
})

describe('moving a note to a deleted list', () => {
  it('handles 404 and refreshes the catalog without double-submitting', async () => {
    const api = createNotesApi()
    const requests = mockApi(
      withOverride(api.respond, (request) => {
        if (request.method === 'PUT' && request.url === `${NOTES_PATH}/${NOTE_1_ID}/list`) {
          api.state.lists = api.state.lists.filter((list) => list.id !== NOTE_LIST_HOME_ID)

          return errorReply(404, 'note_list_not_found')
        }

        return null
      }),
    )

    renderApp(`/notes/${NOTE_LIST_WORK_ID}`)
    await screen.findByRole('heading', { level: 1, name: 'Praca' })
    const dialog = await openMoveDialog('Plan na kwartał')
    const target = within(dialog).getByRole('button', { name: 'Dom' })

    act(() => {
      target.click()
      target.click()
    })
    expect(await within(dialog).findByText('Nie znaleziono listy notatek.')).toBeTruthy()
    await waitFor(() => {
      expect(within(dialog).queryByRole('button', { name: 'Dom' })).toBeNull()
    })
    expect(
      requests.filter((request) => request.method === 'PUT' && request.url.endsWith('/list')),
    ).toHaveLength(1)
    expect(
      requests.filter((request) => request.method === 'GET' && request.url === NOTE_LISTS_PATH)
        .length,
    ).toBeGreaterThanOrEqual(2)
  })
})

describe('moving a note that was archived', () => {
  it('handles 409 and refreshes the note details', async () => {
    const api = createNotesApi()
    const requests = mockApi(
      withOverride(api.respond, (request) => {
        if (request.method === 'PUT' && request.url === `${NOTES_PATH}/${NOTE_1_ID}/list`) {
          api.state.notes = api.state.notes.map((note) =>
            note.id === NOTE_1_ID ? { ...note, archived: true } : note,
          )

          return errorReply(409, 'note_archived')
        }

        return null
      }),
    )

    renderApp(`/notes/${NOTE_LIST_WORK_ID}`)
    await screen.findByRole('heading', { level: 1, name: 'Praca' })
    const dialog = await openMoveDialog('Plan na kwartał')

    fireEvent.click(within(dialog).getByRole('button', { name: 'Skrzynka' }))
    expect(
      await within(dialog).findByText('Notatka jest zarchiwizowana. Przywróć ją, aby ją zmienić.'),
    ).toBeTruthy()
    await waitFor(() => {
      expect(
        requests.filter(
          (request) => request.method === 'GET' && request.url === `${NOTES_PATH}/${NOTE_1_ID}`,
        ).length,
      ).toBeGreaterThanOrEqual(2)
    })
  })
})

describe('a double list create', () => {
  it('sends one create request for two quick clicks', async () => {
    const requests = mockApi(createNotesApi().respond)

    renderApp('/notes/lists')
    await screen.findByRole('heading', { level: 1, name: 'Moje listy' })
    fireEvent.click(screen.getByRole('button', { name: 'Nowa lista' }))
    const dialog = await screen.findByRole('dialog', { name: 'Nowa lista' })

    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'Nowa lista test' } })
    const create = within(dialog).getByRole<HTMLButtonElement>('button', { name: 'Utwórz' })

    act(() => {
      create.click()
      create.click()
    })
    await waitFor(() => {
      expect(requests.filter((request) => request.method === 'POST')).toHaveLength(1)
    })
  })
})

describe('a double list delete', () => {
  it('sends one delete request for two quick clicks on an empty list', async () => {
    const requests = mockApi(createNotesApi().respond)

    renderApp('/notes/lists')
    await screen.findByRole('heading', { level: 1, name: 'Moje listy' })
    await within(card()).findByText('Dom')
    openListMenu('Dom')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Usuń listę' }))
    const dialog = await screen.findByRole('dialog', { name: 'Usunąć listę „Dom”?' })
    const confirm = within(dialog).getByRole<HTMLButtonElement>('button', { name: 'Usuń listę' })

    act(() => {
      confirm.click()
      confirm.click()
    })
    await waitFor(() => {
      expect(requests.filter((request) => request.method === 'DELETE')).toHaveLength(1)
    })
  })
})

describe('the order after a failed move', () => {
  it('keeps the saved order, then applies a retried move', async () => {
    const api = createNotesApi()
    let fail = true
    const requests = mockApi(
      withOverride(api.respond, (request) => {
        if (
          request.method === 'PUT' &&
          request.url === `${NOTE_LISTS_PATH}/${NOTE_LIST_HOME_ID}/position` &&
          fail
        ) {
          fail = false

          return errorReply(500, 'internal_error')
        }

        return null
      }),
    )

    renderApp('/notes/lists')
    await screen.findByRole('heading', { level: 1, name: 'Moje listy' })
    await within(card()).findByText('Dom')
    openListMenu('Dom')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Przenieś wyżej' }))
    expect(await screen.findByText('Nie udało się zmienić kolejności list.')).toBeTruthy()
    expect(rowNames()).toEqual(['Skrzynka', 'Praca', 'Dom'])
    fireEvent.click(screen.getByRole('button', { name: 'Ponów zmianę kolejności' }))
    await waitFor(() => {
      expect(rowNames()).toEqual(['Skrzynka', 'Dom', 'Praca'])
    })
    expect(requests.filter((request) => request.method === 'PUT')).toHaveLength(2)
  })
})
