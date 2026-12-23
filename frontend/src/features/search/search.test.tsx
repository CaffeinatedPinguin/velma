import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../../app/i18n'
import type { AppRouter } from '../../app/router'
import type { NoteResponse } from '../../shared/api/generated/types'
import { Language } from '../../shared/i18n/language'
import { mockApi, restoreApi } from '../../test/apiAdapter'
import type { ApiReply, ApiRequest } from '../../test/apiAdapter'
import { NOTE_INBOX, NOTE_LIST_HOME_ID, NOTE_LIST_WORK_ID, NOTE_WORK } from '../../test/notesApi'
import { renderApp } from '../../test/renderApp'
import { SEARCH_PATH, searchResponder } from '../../test/searchApi'
import { TAGS, TAG_HOME } from '../../test/tagsApi'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../test/viewport'
import { findNoteEditor } from '../../test/noteEditor'

const SAME_TITLE = 'Wspólny tytuł'
const HOME_NOTE_ID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'
const HOME_TITLE_NOTE: NoteResponse = {
  ...NOTE_WORK,
  id: HOME_NOTE_ID,
  listId: NOTE_LIST_HOME_ID,
  title: SAME_TITLE,
  content: 'Treść domu',
  tagIds: [TAG_HOME.id],
}
const WORK_TITLE_NOTE: NoteResponse = {
  ...NOTE_WORK,
  title: SAME_TITLE,
  content: 'Treść pracy',
  tagIds: [],
}
const INBOX_TITLE_NOTE: NoteResponse = {
  ...NOTE_INBOX,
  title: SAME_TITLE,
  content: 'Treść skrzynki',
  tagIds: [],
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

function searchRequests(requests: readonly ApiRequest[]): ApiRequest[] {
  return requests.filter((request) => request.method === 'GET' && request.url === SEARCH_PATH)
}

function paramsOf(request: ApiRequest | undefined): Record<string, unknown> {
  return (request?.params ?? {}) as Record<string, unknown>
}

async function typeQuery(value: string): Promise<void> {
  const input = await screen.findByRole('searchbox')

  fireEvent.change(input, { target: { value } })
}

function clickScope(name: string): void {
  const group = screen.getByRole('group', { name: 'Zakres wyszukiwania' })

  fireEvent.click(within(group).getByRole('button', { name }))
}

async function expectScopeResult(content: string): Promise<void> {
  await waitFor(() => {
    const link = screen.getByRole('link', { name: new RegExp(SAME_TITLE) })

    expect(link.textContent).toContain(content)
  })
}

async function waitForLocation(
  router: AppRouter,
  search: Readonly<Record<string, string>>,
): Promise<void> {
  await waitFor(() => {
    expect(router.state.location.search).toEqual(search)
  })
}

function goBack(router: AppRouter): void {
  act(() => {
    router.history.back()
  })
}

async function expectScope(
  router: AppRouter,
  search: Readonly<Record<string, string>>,
  content: string,
): Promise<void> {
  await waitForLocation(router, search)
  await expectScopeResult(content)
}

describe('the desktop top bar search', () => {
  it('sends the active list scope and opens a note result', async () => {
    const notes = [WORK_TITLE_NOTE, HOME_TITLE_NOTE, INBOX_TITLE_NOTE]
    const requests = mockApi(searchResponder({ notes, tags: TAGS }))

    renderApp(`/notes/${NOTE_LIST_WORK_ID}`)

    await typeQuery(SAME_TITLE)

    const result = await screen.findByRole('link', { name: new RegExp(SAME_TITLE) })
    const params = paramsOf(searchRequests(requests)[0])

    expect(params.q).toBe(SAME_TITLE)
    expect(params.noteListId).toBe(NOTE_LIST_WORK_ID)
    expect(params.noteInbox).toBeUndefined()
    expect(screen.getByRole('heading', { name: 'Notatki' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Tagi' })).toBeNull()
    expect(screen.getByRole('region', { name: 'Wyniki wyszukiwania' })).toBeTruthy()
    expect(screen.getByRole('status').textContent).toContain('Notatki: 1')

    fireEvent.click(result)
    await findNoteEditor(SAME_TITLE)
  })
})

describe('the desktop search scope', () => {
  it('keeps results scoped to the chosen list and Inbox across switches and Back', async () => {
    const notes = [WORK_TITLE_NOTE, HOME_TITLE_NOTE, INBOX_TITLE_NOTE]

    mockApi(searchResponder({ notes, tags: [] }))
    const { router } = renderApp(
      `/search?q=${encodeURIComponent(SAME_TITLE)}&listId=${NOTE_LIST_WORK_ID}`,
    )

    await expectScopeResult('Treść pracy')
    clickScope('Dom')
    await expectScope(router, { q: SAME_TITLE, listId: NOTE_LIST_HOME_ID }, 'Treść domu')
    clickScope('Skrzynka')
    await expectScope(router, { q: SAME_TITLE, inbox: '1' }, 'Treść skrzynki')
    goBack(router)
    await expectScope(router, { q: SAME_TITLE, listId: NOTE_LIST_HOME_ID }, 'Treść domu')
    goBack(router)
    await expectScope(router, { q: SAME_TITLE, listId: NOTE_LIST_WORK_ID }, 'Treść pracy')
  })
})

describe('the desktop tag result', () => {
  it('navigates to the tags screen and focuses its heading', async () => {
    mockApi(searchResponder({ notes: [], tags: [TAG_HOME], catalog: TAGS }))
    renderApp('/search?q=dom')

    const link = await screen.findByRole('link', { name: /Dom/ })

    fireEvent.click(link)
    const heading = await screen.findByRole('heading', { level: 1, name: 'Tagi' })

    await waitFor(() => {
      expect(document.activeElement).toBe(heading)
    })
  })
})

describe('search query tokens and suggestions', () => {
  it('suggests #tags from the catalog and sends the chosen tag token', async () => {
    viewport(PHONE_WIDTH)
    const requests = mockApi(searchResponder({ notes: [], tags: [TAG_HOME], catalog: TAGS }))

    renderApp('/search')

    await typeQuery('#do')
    const suggestions = await screen.findByRole('list', { name: 'Podpowiedzi tagów' })

    fireEvent.click(within(suggestions).getByRole('button', { name: /Dom/ }))

    await waitFor(() => {
      expect(paramsOf(searchRequests(requests).at(-1)).q).toBe('#Dom')
    })
    expect(screen.getByRole<HTMLInputElement>('searchbox').value).toBe('#Dom')
  })

  it('sends #tag tokens literally and shows the empty result state', async () => {
    const requests = mockApi(searchResponder({ notes: [WORK_TITLE_NOTE], tags: TAGS }))

    renderApp('/search?q=%23nieznany')

    expect(await screen.findByText('Nic nie znaleziono dla „#nieznany”.')).toBeTruthy()
    expect(paramsOf(searchRequests(requests)[0]).q).toBe('#nieznany')
  })
})

describe('search content safety', () => {
  it('renders the query and result text literally when it contains a script tag', async () => {
    const dangerous = '<script>alert(1)</script>'
    const note: NoteResponse = {
      ...NOTE_WORK,
      title: dangerous,
      content: '<img src=x onerror=alert(1)>',
    }

    mockApi(
      searchResponder({
        notes: [note],
        tags: [],
        search: () => ({ status: 200, data: { notes: [note], tags: [] } }),
      }),
    )
    const { container } = renderApp(`/search?q=${encodeURIComponent(dangerous)}`)

    expect(await screen.findByText(dangerous)).toBeTruthy()
    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('img')).toBeNull()
  })
})

describe('search empty and long queries', () => {
  it('shows the empty state without calling the API for a blank query', async () => {
    const requests = mockApi(searchResponder())

    renderApp('/search?q=%20%20')

    expect(await screen.findByText('Wpisz frazę, aby wyszukać notatki i tagi.')).toBeTruthy()
    expect(searchRequests(requests)).toHaveLength(0)
  })

  it('rejects a query longer than 200 characters without calling the API', async () => {
    const requests = mockApi(searchResponder())

    renderApp(`/search?q=${'a'.repeat(201)}`)

    expect(await screen.findByText(/najwyżej 200 znaków/)).toBeTruthy()
    expect(searchRequests(requests)).toHaveLength(0)
  })
})

describe('search network errors', () => {
  it('shows the failure and retries the request', async () => {
    let fail = true
    const requests = mockApi(
      searchResponder({
        notes: [NOTE_WORK],
        search: (): ApiReply | undefined => {
          if (fail) {
            fail = false

            return {
              status: 500,
              data: { status: 500, code: 'internal_error', detail: '', params: {}, errors: [] },
            }
          }

          return { status: 200, data: { notes: [NOTE_WORK], tags: [] } }
        },
      }),
    )

    renderApp('/search?q=plan')

    expect(await screen.findByText('Nie udało się wczytać wyników wyszukiwania.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }))
    expect(await screen.findByRole('link', { name: /Plan na kwartał/ })).toBeTruthy()
    expect(searchRequests(requests)).toHaveLength(2)
  })
})

describe('search rejected queries', () => {
  it('shows the invalid query alert for a 400 answer', async () => {
    mockApi(
      searchResponder({
        search: () => ({
          status: 400,
          data: {
            status: 400,
            code: 'search_query_invalid',
            detail: '',
            params: {},
            errors: [],
          },
        }),
      }),
    )
    renderApp('/search?q=bad')

    expect(await screen.findByText('Zapytanie wyszukiwania jest nieprawidłowe.')).toBeTruthy()
  })
})

describe('the phone search screen', () => {
  it('opens from the notes header with the list scope and clears the query', async () => {
    viewport(PHONE_WIDTH)
    const requests = mockApi(searchResponder({ notes: [NOTE_WORK], tags: [] }))
    const { router } = renderApp(`/notes/${NOTE_LIST_WORK_ID}`)

    const open = await screen.findByRole('link', {
      name: 'Otwórz wyszukiwanie notatek i tagów',
    })

    fireEvent.click(open)
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/search')
    })
    expect(router.state.location.search).toEqual({ listId: NOTE_LIST_WORK_ID })

    await typeQuery('Plan')
    expect(await screen.findByRole('link', { name: /Plan na kwartał/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Wyczyść pole' }))
    expect(await screen.findByText('Wpisz frazę, aby wyszukać notatki i tagi.')).toBeTruthy()
    expect(paramsOf(searchRequests(requests).at(-1)).noteListId).toBe(NOTE_LIST_WORK_ID)
  })
})
