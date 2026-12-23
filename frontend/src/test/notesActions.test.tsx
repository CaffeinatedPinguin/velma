import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../app/i18n'
import type { NoteResponse, PageResponseNoteResponse } from '../shared/api/generated/types'
import { Language } from '../shared/i18n/language'
import { mockApi, restoreApi } from './apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from './apiAdapter'
import {
  createNotesApi,
  jsonBody,
  NOTE_1_ID,
  NOTE_2_ID,
  NOTE_INBOX,
  NOTE_LIST_WORK_ID,
  NOTE_WORK,
  NOTES_PATH,
} from './notesApi'
import { renderApp } from './renderApp'
import { DESKTOP_WIDTH, viewport } from './viewport'
import { utf16Offset } from '../features/notes/model'
import { appendedFragment } from './noteEditor'

const FAILURE: ApiReply = {
  status: 500,
  data: { status: 500, code: 'internal_error', detail: '', params: {}, errors: [] },
}

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
  viewport(DESKTOP_WIDTH)
})

function appendRequests(requests: readonly ApiRequest[]): ApiRequest[] {
  return requests.filter(
    (request) => request.method === 'POST' && request.url.endsWith(`/${NOTE_1_ID}/append`),
  )
}

interface NoteListParams {
  readonly pinned?: boolean
  readonly updatedAfter?: string
  readonly sort?: string
}

function listParams(request: ApiRequest): NoteListParams {
  const raw = (request.params ?? {}) as Record<string, unknown>

  return {
    ...(raw.pinned === true ? { pinned: true } : {}),
    ...(typeof raw.updatedAfter === 'string' ? { updatedAfter: raw.updatedAfter } : {}),
    ...(typeof raw.sort === 'string' ? { sort: raw.sort } : {}),
  }
}

async function openDetail(title: string): Promise<void> {
  fireEvent.click(await screen.findByText(title))
  await screen.findByRole('button', { name: 'Edytuj' })
}

async function openAppendDialog(): Promise<HTMLElement> {
  fireEvent.click(screen.getByRole('button', { name: 'Doklej' }))

  return screen.findByRole('dialog', { name: 'Doklej do notatki' })
}

function submitFragment(dialog: HTMLElement, text: string): void {
  fireEvent.change(within(dialog).getByRole('textbox', { name: 'Fragment' }), {
    target: { value: text },
  })
  fireEvent.click(within(dialog).getByRole('button', { name: 'Doklej' }))
}

function failFirstAppend(base: ApiResponder): { respond: ApiResponder; count: () => number } {
  let attempts = 0
  const respond: ApiResponder = (request) => {
    if (request.method === 'POST' && request.url.endsWith(`/${NOTE_1_ID}/append`)) {
      attempts += 1
      if (attempts === 1) {
        return FAILURE
      }
    }

    return base(request)
  }

  return { respond, count: () => attempts }
}

describe('append retry', () => {
  it('reuses the requestId when the same text is retried after a failure', async () => {
    const api = createNotesApi()
    const controller = failFirstAppend(api.respond)
    const requests = mockApi(controller.respond)

    renderApp('/notes')
    await openDetail('Plan na kwartał')
    const dialog = await openAppendDialog()

    submitFragment(dialog, 'dopisany tekst')

    const retry = await within(dialog).findByRole('button', { name: 'Spróbuj ponownie' })

    fireEvent.click(retry)

    await waitFor(() => {
      expect(appendRequests(requests)).toHaveLength(2)
    })
    const [first, second] = appendRequests(requests).map((request) => jsonBody(request))

    expect([first?.content, second?.content]).toEqual(['dopisany tekst', 'dopisany tekst'])
    expect(first?.requestId).toBe(second?.requestId)
    await waitFor(() => {
      expect(appendedFragment()).toBe('dopisany tekst')
    })
  })
})

describe('append text change', () => {
  it('uses a new requestId when the text changes in the same composer', async () => {
    const api = createNotesApi()
    const controller = failFirstAppend(api.respond)
    const requests = mockApi(controller.respond)

    renderApp('/notes')
    await openDetail('Plan na kwartał')
    const dialog = await openAppendDialog()

    submitFragment(dialog, 'pierwszy tekst')
    await within(dialog).findByRole('button', { name: 'Spróbuj ponownie' })
    submitFragment(dialog, 'drugi tekst')

    await waitFor(() => {
      expect(appendRequests(requests)).toHaveLength(2)
    })
    const [first, second] = appendRequests(requests).map((request) => jsonBody(request))

    expect(second?.content).toBe('drugi tekst')
    expect(second?.requestId).not.toBe(first?.requestId)
  })
})

describe('append highlight', () => {
  it('highlights the appended fragment with a UTF-16 offset after an emoji', async () => {
    const note: NoteResponse = {
      ...NOTE_INBOX,
      id: NOTE_1_ID,
      title: 'Emoji',
      content: '😀 start',
    }
    const api = createNotesApi([note])

    mockApi(api.respond)
    renderApp('/notes')
    await openDetail('Emoji')
    const dialog = await openAppendDialog()

    submitFragment(dialog, 'nowy')

    await waitFor(() => {
      expect(appendedFragment()).toBe('nowy')
    })
    expect(utf16Offset('😀 start', 7)).toBe(8)
    expect(screen.getByTestId('note-content').textContent).toBe('😀 start\n\nnowy')
  })
})

describe('note actions', () => {
  it('archives and deletes a note through the row menu', async () => {
    const api = createNotesApi()
    const requests = mockApi(api.respond)

    renderApp('/notes')
    fireEvent.click(await screen.findByRole('button', { name: 'Akcje notatki „Plan na kwartał”' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Archiwizuj' }))
    await waitFor(() => {
      expect(requests.some((request) => request.method === 'PATCH')).toBe(true)
    })
    const patch = requests.find((request) => request.method === 'PATCH')

    expect(jsonBody(patch)).toEqual({ archived: true })

    fireEvent.click(await screen.findByRole('button', { name: 'Akcje notatki „Lista zakupów”' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Usuń' }))
    const dialog = await screen.findByRole('dialog', { name: 'Usunąć notatkę?' })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Usuń notatkę' }))
    await waitFor(() => {
      expect(
        requests.some(
          (request) => request.method === 'DELETE' && request.url === `${NOTES_PATH}/${NOTE_2_ID}`,
        ),
      ).toBe(true)
    })
  })
})

describe('the global new note', () => {
  it('opens the new note editor and creates the note on the current list', async () => {
    const requests = mockApi(createNotesApi().respond)

    renderApp(`/notes/${NOTE_LIST_WORK_ID}`)
    await screen.findByRole('heading', { level: 1, name: 'Praca' })
    const header = await screen.findByRole('banner')

    fireEvent.click(within(header).getByRole('button', { name: 'Dodaj' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: /Nowa notatka/ }))
    fireEvent.change(await screen.findByRole('textbox', { name: 'Treść' }), {
      target: { value: 'Nowa treść notatki' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Utwórz notatkę' }))

    await waitFor(() => {
      expect(
        requests.some((request) => request.method === 'POST' && request.url === NOTES_PATH),
      ).toBe(true)
    })
    const post = requests.find((request) => request.method === 'POST' && request.url === NOTES_PATH)

    expect(jsonBody(post)).toEqual({
      title: null,
      content: 'Nowa treść notatki',
      tagIds: [],
      listId: NOTE_LIST_WORK_ID,
    })
  })
})

describe('the global append dialog', () => {
  it('opens with a note picker and appends text', async () => {
    const requests = mockApi(createNotesApi().respond)

    renderApp('/notes')
    const header = await screen.findByRole('banner')

    fireEvent.click(within(header).getByRole('button', { name: 'Dodaj' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: /Doklej do notatki/ }))
    const dialog = await screen.findByRole('dialog', { name: 'Doklej do notatki' })

    fireEvent.click(await within(dialog).findByRole('button', { name: /Plan na kwartał/ }))
    submitFragment(dialog, 'globalny dopisek')
    await waitFor(() => {
      expect(appendRequests(requests)).toHaveLength(1)
    })
    expect(jsonBody(appendRequests(requests)[0]).content).toBe('globalny dopisek')
  })
})

describe('list filters', () => {
  it('sends the pinned filter, recent window and chosen sort', async () => {
    const requests = mockApi(createNotesApi().respond)

    renderApp('/notes')
    await screen.findByText('Plan na kwartał')
    fireEvent.click(screen.getByRole('button', { name: 'Przypięte' }))
    await waitFor(() => {
      expect(
        requests.some(
          (request) => request.url === NOTES_PATH && listParams(request).pinned === true,
        ),
      ).toBe(true)
    })
    fireEvent.click(screen.getByRole('button', { name: 'Zmienione w ostatnich 7 dniach' }))
    await waitFor(() => {
      expect(
        requests.some(
          (request) =>
            request.url === NOTES_PATH && typeof listParams(request).updatedAfter === 'string',
        ),
      ).toBe(true)
    })
    fireEvent.click(screen.getByRole('button', { name: /Sortuj:/ }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Tytuł rosnąco' }))
    await waitFor(() => {
      expect(
        requests.some(
          (request) => request.url === NOTES_PATH && listParams(request).sort === 'title,asc',
        ),
      ).toBe(true)
    })
  })
})

describe('list pagination', () => {
  it('shows the next page on request and keeps the count', async () => {
    const api = createNotesApi()
    const page = (items: NoteResponse[], pageNumber: number): PageResponseNoteResponse => ({
      items,
      page: pageNumber,
      size: 1,
      totalElements: 2,
      totalPages: 2,
    })
    const respond: ApiResponder = (request) => {
      if (request.method === 'GET' && request.url === NOTES_PATH) {
        const pageNumber = (request.params as { page?: number }).page ?? 0

        return {
          status: 200,
          data: pageNumber === 0 ? page([NOTE_INBOX], 0) : page([NOTE_WORK], 1),
        }
      }

      return api.respond(request)
    }

    mockApi(respond)
    renderApp('/notes')
    expect(await screen.findByText('Lista zakupów')).toBeTruthy()
    expect(screen.queryByText('Plan na kwartał')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Pokaż kolejne' }))
    expect(await screen.findByText('Plan na kwartał')).toBeTruthy()
  })
})
