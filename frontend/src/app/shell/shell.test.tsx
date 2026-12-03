import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_LANGUAGE } from '../../shared/i18n/language'
import { apiKey, mockApi, restoreApi } from '../../test/apiAdapter'
import type { ApiResponder } from '../../test/apiAdapter'
import { renderApp } from '../../test/renderApp'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../test/viewport'
import i18n from '../i18n'

const ME_PATH = ['', 'api', 'v1', 'me'].join('/')

const PERSON = {
  id: '3f1d1c4e-0000-4000-8000-000000000001',
  displayName: 'Anna',
  loginMethod: 'LOCAL',
  timeZone: 'Europe/Warsaw',
  language: 'PL',
}

function respondWith(): ApiResponder {
  return (request) => {
    if (apiKey(request.method, request.url) === apiKey('GET', ME_PATH)) {
      return { status: 200, data: PERSON }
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

describe('phone footer', () => {
  it('reserves the bottom safe area in the footer height and page offset', async () => {
    viewport(PHONE_WIDTH)
    mockApi(respondWith())
    renderApp('/')

    await screen.findByRole('link', { name: 'Dziś' })

    const inlineCss = Array.from(document.querySelectorAll('style[data-mantine-styles="inline"]'))
      .map((style) => style.textContent)
      .join('\n')

    // The configured footer height must carry the inset; otherwise AppShell
    // offsets the page by less than the fixed footer actually covers.
    expect(inlineCss).toContain(
      '--app-shell-footer-height:calc(4.5rem + env(safe-area-inset-bottom))',
    )
    expect(inlineCss).toContain(
      '--app-shell-footer-offset:calc(4.5rem + env(safe-area-inset-bottom))',
    )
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
