import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_LANGUAGE } from '../../shared/i18n/language'
import { apiKey, mockApi, restoreApi } from '../../test/apiAdapter'
import type { ApiResponder } from '../../test/apiAdapter'
import { renderApp } from '../../test/renderApp'
import { tasksResponder } from '../../test/tasksApi'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../test/viewport'
import i18n from '../i18n'

const ME_PATH = ['', 'api', 'v1', 'me'].join('/')
const LANGUAGE_PATH = ['', 'api', 'v1', 'profile', 'language'].join('/')
const TIME_ZONE_PATH = ['', 'api', 'v1', 'profile', 'timezone'].join('/')
const SESSIONS_PATH = ['', 'api', 'v1', 'me', 'sessions'].join('/')

const PERSON = {
  id: '3f1d1c4e-0000-4000-8000-000000000001',
  displayName: 'Anna',
  loginMethod: 'LOCAL',
  mustChangePassword: false,
  timeZone: 'Europe/Warsaw',
  language: 'PL',
}

function respondWith(): ApiResponder {
  return (request) => {
    const key = apiKey(request.method, request.url)

    if (key === apiKey('GET', ME_PATH)) {
      return { status: 200, data: PERSON }
    }

    if (key === apiKey('GET', LANGUAGE_PATH)) {
      return { status: 200, data: { effectiveLanguage: 'PL', language: null } }
    }

    if (key === apiKey('GET', TIME_ZONE_PATH)) {
      return { status: 200, data: { effectiveZone: 'Europe/Warsaw', zone: null } }
    }

    if (key === apiKey('GET', SESSIONS_PATH)) {
      return { status: 200, data: [] }
    }

    return { status: 204 }
  }
}

beforeEach(async () => {
  await i18n.changeLanguage(DEFAULT_LANGUAGE)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
  viewport(DESKTOP_WIDTH)
})

describe('desktop shell', () => {
  it('shows the sidebar navigation and the top bar with one sign-out action', async () => {
    mockApi(respondWith())
    renderApp('/')

    expect(await screen.findByRole('link', { name: 'Dziś' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ustawienia' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Wyloguj' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Więcej' })).toBeNull()
  })
})

describe('layout switch', () => {
  it('keeps the time-zone draft when the viewport turns into the phone shell', async () => {
    mockApi(respondWith())
    renderApp('/settings')

    const zone = await screen.findByRole<HTMLInputElement>('combobox')

    fireEvent.change(zone, { target: { value: 'America/New_York' } })
    expect(zone.value).toBe('America/New_York')

    act(() => {
      viewport(PHONE_WIDTH)
    })

    expect(await screen.findByRole('button', { name: 'Więcej' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Dziś' })).toBeTruthy()
    expect(screen.getByRole<HTMLInputElement>('combobox').value).toBe('America/New_York')
  })
})

describe('phone shell', () => {
  it('keeps Settings and sign-out in the More sheet', async () => {
    viewport(PHONE_WIDTH)
    mockApi(respondWith())
    renderApp('/')

    expect(await screen.findByRole('link', { name: 'Dziś' })).toBeTruthy()
    const more = screen.getByRole('button', { name: 'Więcej' })

    expect(screen.queryByRole('link', { name: 'Ustawienia' })).toBeNull()

    more.focus()
    fireEvent.click(more)

    const sheet = await screen.findByRole('dialog', { name: 'Więcej' })

    expect(sheet.getAttribute('aria-modal')).toBe('true')
    expect(within(sheet).getByRole('link', { name: 'Ustawienia' })).toBeTruthy()
    expect(within(sheet).getByRole('button', { name: 'Wyloguj' })).toBeTruthy()

    fireEvent.keyDown(sheet, { key: 'Escape' })

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Więcej' })).toBeNull()
    })
    await waitFor(() => {
      expect(document.activeElement).toBe(more)
    })
  })
})

describe('the phone quick-add sheet', () => {
  async function openQuickAdd(): Promise<{
    readonly add: HTMLElement
    readonly sheet: HTMLElement
    readonly footer: HTMLElement
  }> {
    viewport(PHONE_WIDTH)
    mockApi(tasksResponder())
    renderApp('/today')
    const footer = await screen.findByRole('contentinfo')
    const add = within(footer).getByRole('button', { name: 'Dodaj' })

    add.focus()
    fireEvent.click(add)
    const sheet = await screen.findByRole('dialog', { name: 'Szybkie dodawanie' })

    return { add, sheet, footer }
  }

  it('is a non-modal named dialog that keeps the bottom bar reachable by keyboard', async () => {
    const { add, sheet, footer } = await openQuickAdd()

    expect(sheet.getAttribute('aria-modal')).toBe('false')

    const more = within(footer).getByRole('button', { name: 'Więcej' })

    more.focus()
    expect(document.activeElement).toBe(more)

    fireEvent.keyDown(document.body, { key: 'Escape' })
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Szybkie dodawanie' })).toBeNull()
    })
    expect(document.activeElement).toBe(add)
  })

  it('closes when the dimmed page under it is tapped', async () => {
    await openQuickAdd()
    fireEvent.click(screen.getByTestId('quick-add-backdrop'))
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Szybkie dodawanie' })).toBeNull()
    })
  })
})

describe('phone bottom bar', () => {
  it('shows Today, Lists, Add and More and keeps Upcoming in the Lists sheet', async () => {
    viewport(PHONE_WIDTH)
    mockApi(tasksResponder())
    renderApp('/upcoming')

    const footer = await screen.findByRole('contentinfo')

    expect(within(footer).getByRole('link', { name: 'Dziś' })).toBeTruthy()
    expect(within(footer).getByRole('button', { name: 'Dodaj' })).toBeTruthy()
    const lists = within(footer).getByRole('button', { name: 'Listy' })

    expect(within(footer).getByRole('button', { name: 'Więcej' }).hasAttribute('data-active')).toBe(
      false,
    )
    expect(lists.hasAttribute('data-active')).toBe(true)
    expect(lists.hasAttribute('aria-current')).toBe(false)

    fireEvent.click(lists)
    const sheet = await screen.findByRole('dialog', { name: 'Listy' })
    const upcoming = within(sheet).getByRole('link', { name: 'Nadchodzące' })

    expect(upcoming.getAttribute('aria-current')).toBe('page')
    expect(within(sheet).getByRole('link', { name: 'Dziś' })).toBeTruthy()
  })
})

describe('the phone More sheet', () => {
  it('lists every module in the More sheet', async () => {
    viewport(PHONE_WIDTH)
    mockApi(tasksResponder())
    renderApp('/upcoming')

    const footer = await screen.findByRole('contentinfo')

    fireEvent.click(within(footer).getByRole('button', { name: 'Więcej' }))
    const sheet = await screen.findByRole('dialog', { name: 'Więcej' })
    const tasks = within(sheet).getByRole('link', { name: 'Zadania' })

    expect(tasks.getAttribute('data-active')).toBe('true')
    expect(within(sheet).getByRole('link', { name: 'Notatki' })).toBeTruthy()
  })
})

describe('the phone More button', () => {
  it('highlights More on a screen that lives in its sheet without claiming a page', async () => {
    viewport(PHONE_WIDTH)
    mockApi(respondWith())
    renderApp('/settings')

    const footer = await screen.findByRole('contentinfo')
    const more = within(footer).getByRole('button', { name: 'Więcej' })

    await waitFor(() => {
      expect(more.hasAttribute('data-active')).toBe(true)
    })
    expect(more.hasAttribute('aria-current')).toBe(false)
  })
})
