import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../app/i18n'
import type { AppRouter } from '../../app/router'
import type { NoteResponse } from '../../shared/api/generated/types'
import { Language } from '../../shared/i18n/language'
import { mockApi, restoreApi } from '../../test/apiAdapter'
import type { ApiRequest } from '../../test/apiAdapter'
import { NOTE_WORK } from '../../test/notesApi'
import { renderApp } from '../../test/renderApp'
import { SEARCH_PATH, searchResponder } from '../../test/searchApi'
import { TAGS, TAG_HOME } from '../../test/tagsApi'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../test/viewport'
import { SEARCH_DEBOUNCE_MS, SEARCH_SNIPPET_MAX_LENGTH } from './model'

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
  viewport(DESKTOP_WIDTH)
  vi.useRealTimers()
})

function searchRequests(requests: readonly ApiRequest[]): ApiRequest[] {
  return requests.filter((request) => request.method === 'GET' && request.url === SEARCH_PATH)
}

function paramsOf(request: ApiRequest | undefined): Record<string, unknown> {
  return (request?.params ?? {}) as Record<string, unknown>
}

function goBack(router: AppRouter): void {
  act(() => {
    router.history.back()
  })
}

describe('the desktop search field address sync', () => {
  it('follows navigation, Back and Forward', async () => {
    mockApi(searchResponder({ notes: [NOTE_WORK], tags: [] }))
    const { router } = renderApp('/search?q=pierwsza')
    const input = await screen.findByRole<HTMLInputElement>('searchbox')
    expect(input.value).toBe('pierwsza')

    await router.navigate({ to: '/search', search: { q: 'druga' } })
    await waitFor(() => {
      expect(input.value).toBe('druga')
    })
    goBack(router)
    await waitFor(() => {
      expect(input.value).toBe('pierwsza')
    })
    act(() => {
      router.history.forward()
    })
    await waitFor(() => {
      expect(input.value).toBe('druga')
    })
  })
})

describe('the phone search field address sync', () => {
  it('follows Back to the previous query', async () => {
    viewport(PHONE_WIDTH)
    mockApi(searchResponder({ notes: [NOTE_WORK], tags: [] }))
    const { router } = renderApp('/search?q=pierwsza')
    const input = await screen.findByRole<HTMLInputElement>('searchbox')
    expect(input.value).toBe('pierwsza')

    await router.navigate({ to: '/search', search: { q: 'druga' } })
    await waitFor(() => {
      expect(input.value).toBe('druga')
    })
    goBack(router)
    await waitFor(() => {
      expect(input.value).toBe('pierwsza')
    })
  })
})

describe('the debounced search input', () => {
  it('sends one request after the delay and none per character', async () => {
    const requests = mockApi(searchResponder({ notes: [NOTE_WORK], tags: [] }))
    renderApp('/search')
    const input = await screen.findByRole('searchbox')
    vi.useFakeTimers()

    fireEvent.change(input, { target: { value: 'p' } })
    fireEvent.change(input, { target: { value: 'pl' } })
    fireEvent.change(input, { target: { value: 'plan' } })
    expect(searchRequests(requests)).toHaveLength(0)
    act(() => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS)
    })
    vi.useRealTimers()

    await waitFor(() => {
      expect(searchRequests(requests)).toHaveLength(1)
    })
    expect(paramsOf(searchRequests(requests)[0]).q).toBe('plan')
  })
})

describe('the search Enter key', () => {
  it('submits the query before the debounce delay', async () => {
    const requests = mockApi(searchResponder({ notes: [NOTE_WORK], tags: [] }))
    renderApp('/search')
    const input = await screen.findByRole('searchbox')
    vi.useFakeTimers()

    fireEvent.change(input, { target: { value: 'plan' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    vi.useRealTimers()

    await waitFor(() => {
      expect(searchRequests(requests).some((request) => paramsOf(request).q === 'plan')).toBe(true)
    })
  })
})

describe('the search Escape key', () => {
  it('clears the desktop query on Escape', async () => {
    mockApi(searchResponder({ notes: [NOTE_WORK], tags: [] }))
    const { router } = renderApp('/search?q=plan')
    const input = await screen.findByRole<HTMLInputElement>('searchbox')

    fireEvent.keyDown(input, { key: 'Escape' })
    await waitFor(() => {
      expect(input.value).toBe('')
    })
    await waitFor(() => {
      expect(router.state.location.search).toEqual({})
    })
  })

  it('closes the phone search on Escape when the field is empty', async () => {
    viewport(PHONE_WIDTH)
    mockApi(searchResponder({ notes: [NOTE_WORK], tags: [] }))
    const { router } = renderApp('/search')
    const input = await screen.findByRole('searchbox')

    fireEvent.keyDown(input, { key: 'Escape' })
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/notes')
    })
  })
})

describe('search tag suggestions', () => {
  it('does not offer tag names with spaces because the server splits tokens', async () => {
    viewport(PHONE_WIDTH)
    const spaced = { ...TAG_HOME, id: 'tag-space', name: 'Dom i ogród' }
    mockApi(searchResponder({ notes: [], tags: [], catalog: [spaced, TAG_HOME] }))
    renderApp('/search')
    const input = await screen.findByRole('searchbox')

    fireEvent.change(input, { target: { value: '#do' } })
    const suggestions = await screen.findByRole('list', { name: 'Podpowiedzi tagów' })
    expect(within(suggestions).getByRole('button', { name: /Dom/ })).toBeTruthy()
    expect(within(suggestions).queryByText(/ogród/)).toBeNull()
  })
})

describe('search note snippets', () => {
  it('truncates by code points with an ellipsis and never breaks a surrogate pair', async () => {
    const content = `${'a'.repeat(SEARCH_SNIPPET_MAX_LENGTH - 2)}😀😀😀😀`
    const note: NoteResponse = { ...NOTE_WORK, title: 'Długa notatka', content }
    mockApi(
      searchResponder({
        notes: [note],
        tags: [],
        search: () => ({ status: 200, data: { notes: [note], tags: [] } }),
      }),
    )
    renderApp('/search?q=Długa')

    const link = await screen.findByRole('link', { name: /Długa notatka/ })
    const preview = within(link).getByText(/…$/)
    const text = preview.textContent
    expect(Array.from(text)).toHaveLength(SEARCH_SNIPPET_MAX_LENGTH + 1)
    expect(text).not.toContain('\uFFFD')
  })
})

describe('search result focus', () => {
  it('moves focus to the opened note heading', async () => {
    mockApi(searchResponder({ notes: [NOTE_WORK], tags: [] }))
    renderApp('/search?q=plan')

    const link = await screen.findByRole('link', { name: /Plan na kwartał/ })
    fireEvent.click(link)
    const heading = await screen.findByRole('heading', { level: 2, name: 'Plan na kwartał' })
    await waitFor(() => {
      expect(document.activeElement).toBe(heading)
    })
  })
})

describe('the search results region', () => {
  it('is a live region with a status count', async () => {
    mockApi(searchResponder({ notes: [NOTE_WORK], tags: [TAG_HOME], catalog: TAGS }))
    renderApp('/search?q=plan')

    expect(await screen.findByRole('region', { name: 'Wyniki wyszukiwania' })).toBeTruthy()
    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toContain('Notatki: 1')
    })
  })
})
