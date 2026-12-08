import { TOUCH_TARGET_REM } from '../../shared/ui'
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../../app/i18n'
import type { TagResponse } from '../../shared/api/generated/types'
import { Language } from '../../shared/i18n/language'
import { mockApi, restoreApi } from '../../test/apiAdapter'
import type { ApiReply, ApiRequest } from '../../test/apiAdapter'
import { renderApp } from '../../test/renderApp'
import {
  TAGS,
  TAGS_PATH,
  TAG_FINANCE,
  TAG_HOME,
  tagPage,
  tagResponder,
  tagsCatalogResponder,
} from '../../test/tagsApi'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../test/viewport'

function pageOf(request: ApiRequest): number {
  return (request.params as { readonly page?: number }).page ?? 0
}

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
  restoreApi()
  viewport(DESKTOP_WIDTH)
})

describe('tag list', () => {
  it('shows the desktop rows with pluralised task counts and the menu name', async () => {
    mockApi(tagResponder())
    renderApp('/tags')

    expect(await screen.findByText('Dom')).toBeTruthy()
    expect(screen.getByText('4 zadania')).toBeTruthy()
    expect(screen.getByText('7 zadań')).toBeTruthy()
    expect(screen.getByText('12 zadań')).toBeTruthy()
    expect(screen.getByText('2 zadania')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Akcje tagu „Dom”' })).toBeTruthy()
    expect(screen.getAllByRole('listitem')).toHaveLength(TAGS.length)
  })

  it('shows only the number on the phone', async () => {
    viewport(PHONE_WIDTH)
    mockApi(tagResponder())
    renderApp('/tags')

    expect(await screen.findByText('Dom')).toBeTruthy()
    const row = screen.getByText('Dom').closest('li')
    expect(row).not.toBeNull()
    expect(within(row as HTMLElement).getByText('4')).toBeTruthy()
    expect(screen.queryByText('4 zadania')).toBeNull()
    const menu = screen.getByRole('button', { name: 'Akcje tagu „Dom”' })
    expect(menu.style.minWidth).toBe(TOUCH_TARGET_REM)
    expect(menu.style.minHeight).toBe(TOUCH_TARGET_REM)
  })

  it('renders a name from the API as text, never as markup', async () => {
    const dangerous: TagResponse = { ...TAG_HOME, name: '<img src=x onerror=alert(1)>' }
    mockApi(tagResponder([dangerous]))
    renderApp('/tags')

    expect(await screen.findByText('<img src=x onerror=alert(1)>')).toBeTruthy()
    expect(document.querySelector('img')).toBeNull()
  })
})

describe('tag row without a colour', () => {
  it('does not render the colour bar', async () => {
    mockApi(tagResponder([{ ...TAG_HOME, name: 'Bez koloru', color: null }]))
    renderApp('/tags')

    expect(await screen.findByText('Bez koloru')).toBeTruthy()
    expect(document.querySelector('[data-color]')).toBeNull()
  })
})

describe('catalog loading and errors', () => {
  it('shows three skeleton rows while loading and then the rows', async () => {
    let release: (reply: ApiReply) => void = () => undefined
    const pending = new Promise<ApiReply>((resolve) => {
      release = resolve
    })
    mockApi(tagsCatalogResponder(() => pending))

    renderApp('/tags')

    expect(await screen.findAllByRole('listitem')).toHaveLength(3)
    release({ status: 200, data: tagPage(TAGS) })
    expect(await screen.findByText('Dom')).toBeTruthy()
  })

  it('shows the load error and retries the same query', async () => {
    let fail = true
    const requests = mockApi(
      tagsCatalogResponder(() => {
        if (!fail) {
          return { status: 200, data: tagPage(TAGS) }
        }
        fail = false
        return {
          status: 500,
          data: { status: 500, code: 'internal_error', detail: '', params: {}, errors: [] },
        }
      }),
    )

    renderApp('/tags')

    expect(await screen.findByText('Nie udało się wczytać tagów.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }))
    expect(await screen.findByText('Dom')).toBeTruthy()
    expect(requests.filter((request) => request.url === TAGS_PATH)).toHaveLength(2)
  })
})

describe('a failed catalog refresh', () => {
  it('keeps the loaded rows when the refresh after saving fails', async () => {
    let fail = false
    const requests = mockApi(
      tagsCatalogResponder(() => {
        if (fail) {
          return {
            status: 500,
            data: { status: 500, code: 'internal_error', detail: '', params: {}, errors: [] },
          }
        }
        return { status: 200, data: tagPage(TAGS) }
      }),
    )
    renderApp('/tags')

    expect(await screen.findByText('Dom')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Nowy tag' }))
    const dialog = await screen.findByRole('dialog', { name: 'Nowy tag' })
    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'Podróże' } })

    fail = true
    fireEvent.click(within(dialog).getByRole('button', { name: 'Utwórz' }))

    await waitFor(() => {
      expect(
        requests.filter((request) => request.method === 'GET' && request.url === TAGS_PATH),
      ).toHaveLength(2)
    })
    expect(screen.getByText('Dom')).toBeTruthy()
    expect(screen.getByText('Finanse')).toBeTruthy()
    expect(screen.queryByText('Nie udało się wczytać tagów.')).toBeNull()
  })
})

describe('the tag menu button', () => {
  it('names itself with a tooltip on keyboard focus', async () => {
    mockApi(tagResponder())
    renderApp('/tags')

    const menu = await screen.findByRole('button', { name: 'Akcje tagu „Dom”' })
    menu.focus()

    const tooltip = await screen.findByRole('tooltip')
    expect(tooltip.textContent).toBe('Akcje tagu „Dom”')
    expect(menu.getAttribute('aria-label')).toBe('Akcje tagu „Dom”')
  })
})

describe('catalog content', () => {
  it('shows the empty state with a create action', async () => {
    mockApi(tagResponder([]))
    renderApp('/tags')

    expect(await screen.findByText('Nie masz jeszcze tagów.')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'Nowy tag' }).length).toBeGreaterThan(0)
  })

  it('loads every page of the catalog', async () => {
    const requests = mockApi(
      tagsCatalogResponder((request) =>
        pageOf(request) === 0
          ? { status: 200, data: tagPage([TAG_HOME], 0, 2) }
          : { status: 200, data: tagPage([TAG_FINANCE], 1, 2) },
      ),
    )

    renderApp('/tags')

    expect(await screen.findByText('Dom')).toBeTruthy()
    expect(await screen.findByText('Finanse')).toBeTruthy()
    const pages = requests
      .filter((request) => request.method === 'GET' && request.url === TAGS_PATH)
      .map(pageOf)
      .sort()
    expect(pages).toEqual([0, 1])
  })
})

describe('tag navigation', () => {
  it('links the desktop sidebar to the tags screen', async () => {
    mockApi(tagResponder())
    renderApp('/tags')

    expect(await screen.findByRole('link', { name: 'Tagi' })).toBeTruthy()
  })
})
