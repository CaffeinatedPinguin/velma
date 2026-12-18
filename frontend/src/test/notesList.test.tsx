import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../app/i18n'
import type { NoteResponse } from '../shared/api/generated/types'
import { Language } from '../shared/i18n/language'
import { mockApi, restoreApi } from './apiAdapter'
import type { ApiRequest, ApiResponder } from './apiAdapter'
import { createNotesApi, jsonBody, NOTE_INBOX, NOTE_LIST_WORK_ID, NOTES_PATH } from './notesApi'
import { renderApp } from './renderApp'
import { TAG_HOME } from './tagsApi'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from './viewport'

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
  viewport(DESKTOP_WIDTH)
})

function listRequests(requests: readonly ApiRequest[]): ApiRequest[] {
  return requests.filter((request) => request.method === 'GET' && request.url === NOTES_PATH)
}

function paramsOf(request: ApiRequest | undefined): Record<string, unknown> {
  return (request?.params ?? {}) as Record<string, unknown>
}

async function openDetail(title: string): Promise<void> {
  fireEvent.click(await screen.findByText(title))
  await screen.findByRole('heading', { level: 2, name: title })
}

async function openEditor(title: string): Promise<HTMLInputElement> {
  await openDetail(title)
  fireEvent.click(screen.getByRole('button', { name: 'Edytuj' }))
  return screen.findByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })
}

describe('the note scope in the address', () => {
  it('loads all notes without an inbox or list filter', async () => {
    const requests = mockApi(createNotesApi().respond)
    renderApp('/notes')

    expect(await screen.findByText('Plan na kwartał')).toBeTruthy()
    const params = paramsOf(listRequests(requests)[0])
    expect(params.archived).toBe(false)
    expect(params.sort).toBe('updatedAt,desc')
    expect(params.inbox).toBeUndefined()
    expect(params.listId).toBeUndefined()
  })

  it('filters the Inbox scope from the address', async () => {
    const requests = mockApi(createNotesApi().respond)
    renderApp('/notes/inbox')

    expect(await screen.findByText('Lista zakupów')).toBeTruthy()
    expect(screen.queryByText('Plan na kwartał')).toBeNull()
    expect(paramsOf(listRequests(requests)[0]).inbox).toBe(true)
  })

  it('shows one list by the address and sends its listId', async () => {
    const requests = mockApi(createNotesApi().respond)
    renderApp(`/notes/${NOTE_LIST_WORK_ID}`)

    expect(await screen.findByRole('heading', { level: 1, name: 'Praca' })).toBeTruthy()
    expect(await screen.findByText('Plan na kwartał')).toBeTruthy()
    expect(paramsOf(listRequests(requests)[0]).listId).toBe(NOTE_LIST_WORK_ID)
  })
})

describe('note content safety', () => {
  it('renders script-looking text literally and keeps white-space pre-wrap', async () => {
    const dangerous: NoteResponse = {
      ...NOTE_INBOX,
      title: '<script>alert(1)</script>',
      content: '<img src=x onerror=alert(1)>\nlinia druga',
    }
    mockApi(createNotesApi([dangerous]).respond)
    renderApp('/notes')

    expect(await screen.findByText('<script>alert(1)</script>')).toBeTruthy()
    expect(document.querySelector('script')).toBeNull()
    fireEvent.click(screen.getByText('<script>alert(1)</script>'))
    const content = await screen.findByTestId('note-content')
    expect(content.textContent).toBe(dangerous.content)
    expect(content.style.whiteSpace).toBe('pre-wrap')
    expect(document.querySelector('script')).toBeNull()
    expect(document.querySelector('img')).toBeNull()
  })
})

describe('the note editor draft', () => {
  it('keeps the edit draft when the viewport changes to the phone', async () => {
    mockApi(createNotesApi().respond)
    renderApp('/notes')
    const title = await openEditor('Plan na kwartał')
    fireEvent.change(title, { target: { value: 'Szkic na telefon' } })

    act(() => {
      viewport(PHONE_WIDTH)
    })

    expect(await screen.findByText('Edytuj notatkę')).toBeTruthy()
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Tytuł' }).value).toBe(
      'Szkic na telefon',
    )
  })

  it('closes a clean draft directly and asks before dropping a changed one', async () => {
    mockApi(createNotesApi().respond)
    renderApp('/notes')
    await openEditor('Lista zakupów')
    fireEvent.click(screen.getByRole('button', { name: 'Anuluj' }))
    await waitFor(() => {
      expect(screen.queryByRole('textbox', { name: 'Tytuł' })).toBeNull()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Edytuj' }))
    const again = await screen.findByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })
    fireEvent.change(again, { target: { value: 'Nie zapisuj' } })
    fireEvent.click(screen.getByRole('button', { name: 'Anuluj' }))
    const dialog = await screen.findByRole('dialog', { name: 'Odrzucić zmiany?' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Odrzuć' }))
    await waitFor(() => {
      expect(screen.queryByRole('textbox', { name: 'Tytuł' })).toBeNull()
    })
  })
})

describe('saving a note', () => {
  it('saves exact content without trimming and refreshes the note', async () => {
    const api = createNotesApi()
    const requests = mockApi(api.respond)
    renderApp('/notes')
    const title = await openEditor('Plan na kwartał')
    fireEvent.change(title, { target: { value: 'Nowy tytuł' } })
    fireEvent.change(screen.getByRole('textbox', { name: 'Treść' }), {
      target: { value: '  Nowa treść\nlinia  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }))

    await waitFor(() => {
      expect(requests.some((request) => request.method === 'PUT')).toBe(true)
    })
    const put = requests.find((request) => request.method === 'PUT')
    expect(jsonBody(put)).toEqual({
      title: 'Nowy tytuł',
      content: '  Nowa treść\nlinia  ',
      tagIds: [TAG_HOME.id],
    })
    await waitFor(() => {
      expect(screen.queryByRole('textbox', { name: 'Tytuł' })).toBeNull()
    })
  })
})

async function answerDiscard(name: string): Promise<void> {
  const dialog = await screen.findByRole('dialog', { name: 'Odrzucić zmiany?' })
  fireEvent.click(within(dialog).getByRole('button', { name }))
}

async function editFromRow(title: string): Promise<void> {
  const menu = await screen.findByRole('button', { name: `Akcje notatki „${title}”` })
  fireEvent.click(menu)
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Edytuj' }))
}

function emptyUntilPinned(): ApiResponder {
  const api = createNotesApi()
  return (request) => {
    const params = (request.params ?? {}) as Record<string, unknown>
    if (request.method === 'GET' && request.url === NOTES_PATH && params.pinned !== true) {
      return {
        status: 200,
        data: { items: [], page: 0, size: 50, totalElements: 0, totalPages: 0 },
      }
    }
    return api.respond(request)
  }
}

describe('switching a changed note edit to another note', () => {
  it('asks before it replaces the edited note and keeps the draft on cancel', async () => {
    mockApi(createNotesApi().respond)
    renderApp('/notes')
    await screen.findByRole('heading', { level: 1, name: 'Wszystkie notatki' })
    await editFromRow('Plan na kwartał')
    const title = await screen.findByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })
    fireEvent.change(title, { target: { value: 'szkic notatki A' } })

    await editFromRow('Lista zakupów')
    await answerDiscard('Anuluj')
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Tytuł' }).value).toBe(
      'szkic notatki A',
    )
    expect(screen.queryByRole('dialog', { name: 'Odrzucić zmiany?' })).toBeNull()

    await editFromRow('Lista zakupów')
    await answerDiscard('Odrzuć')
    await waitFor(() => {
      expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Tytuł' }).value).toBe(
        'Lista zakupów',
      )
    })
  })
})

describe('switching a changed local create draft to a note edit', () => {
  it('asks before it replaces the draft and keeps it on cancel', async () => {
    mockApi(emptyUntilPinned())
    renderApp('/notes')
    await screen.findByRole('heading', { level: 1, name: 'Wszystkie notatki' })
    await screen.findByText('Nie masz jeszcze notatek. Dodaj pierwszą, aby zacząć.')
    fireEvent.click(screen.getByRole('button', { name: 'Nowa notatka' }))
    const content = await screen.findByRole<HTMLTextAreaElement>('textbox', { name: 'Treść' })
    fireEvent.change(content, { target: { value: 'lokalny szkic notatki' } })

    fireEvent.click(screen.getByRole('button', { name: 'Przypięte' }))
    await editFromRow('Plan na kwartał')
    await answerDiscard('Anuluj')
    expect(screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Treść' }).value).toBe(
      'lokalny szkic notatki',
    )

    await editFromRow('Plan na kwartał')
    await answerDiscard('Odrzuć')
    await waitFor(() => {
      expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Tytuł' }).value).toBe(
        'Plan na kwartał',
      )
    })
  })
})
