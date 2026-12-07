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
  timeZone: 'Europe/Warsaw',
  language: 'PL',
}

// AppShell publishes its geometry as inline CSS on :root; the shell only
// passes references to the custom properties from shell.module.css.
function inlineStyles(): string {
  return Array.from(document.querySelectorAll('style[data-mantine-styles="inline"]'))
    .map((style) => style.textContent)
    .join('\n')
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

    const css = inlineStyles()
    expect(css).toContain('--app-shell-header-height:var(--shell-header-height)')
    expect(css).toContain('--app-shell-navbar-width:var(--shell-navbar-width)')
  })
})

describe('phone footer', () => {
  it('takes the footer height from the stylesheet without duplicating the safe area', async () => {
    viewport(PHONE_WIDTH)
    mockApi(respondWith())
    renderApp('/')

    await screen.findByRole('link', { name: 'Dziś' })

    // AppShell offsets the page by --app-shell-footer-offset and adds the
    // bottom inset to the fixed footer itself, so our footer height must not
    // carry it again. The value lives in shell.module.css; the inline CSS only
    // references it.
    const css = inlineStyles()
    expect(css).toContain('--app-shell-footer-height:var(--shell-footer-height)')
    expect(css).toContain('--app-shell-footer-offset:var(--shell-footer-height)')

    // The inset rules live in the CSS Module: no appearance values inline.
    expect(screen.getByRole('contentinfo').style.paddingBottom).toBe('')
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

describe('phone bottom bar', () => {
  it('shows Today, Upcoming and More, highlights Upcoming and keeps it out of the sheet', async () => {
    viewport(PHONE_WIDTH)
    mockApi(tasksResponder())
    renderApp('/upcoming')

    const footer = await screen.findByRole('contentinfo')
    expect(within(footer).getByRole('link', { name: 'Dziś' })).toBeTruthy()
    const upcoming = within(footer).getByRole('link', { name: 'Nadchodzące' })
    expect(upcoming.getAttribute('aria-current')).toBe('page')
    const more = within(footer).getByRole('button', { name: 'Więcej' })
    expect(more.hasAttribute('aria-current')).toBe(false)
    expect(more.hasAttribute('data-active')).toBe(false)

    fireEvent.click(more)
    const sheet = await screen.findByRole('dialog', { name: 'Więcej' })
    expect(within(sheet).queryByRole('link', { name: 'Nadchodzące' })).toBeNull()
    expect(within(sheet).getByRole('link', { name: 'Dziś' })).toBeTruthy()
  })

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
