import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../app/i18n'
import type { GetLanguageResponse } from '../shared/api/generated/types'
import { Language } from '../shared/i18n/language'
import { apiKey, mockApi, restoreApi } from '../test/apiAdapter'
import type { ApiResponder } from '../test/apiAdapter'
import { renderApp } from '../test/renderApp'
import { DESKTOP_WIDTH, viewport } from '../test/viewport'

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

const SESSION = {
  id: 'current',
  createdAt: '2026-01-02T03:04:00Z',
  lastUsedAt: '2026-01-02T05:06:00Z',
  ipAddress: '203.0.113.10',
  userAgent: 'Firefox · Windows',
  current: true,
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
      return { status: 200, data: [SESSION] }
    }
    return { status: 204 }
  }
}

interface LanguageState {
  stored: GetLanguageResponse['language']
}

// The server forgets the stored language on DELETE and reports the request
// language in `me` and the profile answer afterwards.
function respondToLanguageReset(state: LanguageState): ApiResponder {
  return (request) => {
    const key = apiKey(request.method, request.url)
    if (key === apiKey('GET', ME_PATH)) {
      return { status: 200, data: { ...PERSON, language: state.stored ?? 'PL' } }
    }
    if (key === apiKey('GET', LANGUAGE_PATH)) {
      const effective = state.stored ?? 'PL'
      return { status: 200, data: { effectiveLanguage: effective, language: state.stored } }
    }
    if (key === apiKey('DELETE', LANGUAGE_PATH)) {
      state.stored = null
      return { status: 204 }
    }
    return respondWith()(request)
  }
}

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
  restoreApi()
})

async function expectSettingsSections(): Promise<void> {
  expect(await screen.findByRole('heading', { level: 1, name: 'Ustawienia' })).toBeTruthy()
  for (const name of ['Profil', 'Preferencje regionalne', 'Język i motyw', 'Moje sesje']) {
    expect(screen.getByRole('heading', { level: 2, name })).toBeTruthy()
  }
  expect(screen.queryByRole('heading', { level: 3 })).toBeNull()

  expect(screen.getByText('Anna')).toBeTruthy()
  expect(screen.getByText('Konto lokalne')).toBeTruthy()
  expect(await screen.findByRole<HTMLInputElement>('combobox')).toHaveProperty(
    'value',
    'Europe/Warsaw',
  )
  expect(await screen.findByText('Firefox · Windows')).toBeTruthy()
}

describe('settings screen', () => {
  it('composes the profile, regional, language and session sections into cards', async () => {
    const requests = mockApi(respondWith())
    renderApp('/settings')

    await expectSettingsSections()

    const sessionLoads = requests.filter(
      (request) => request.method === 'GET' && request.url === SESSIONS_PATH,
    )
    expect(sessionLoads).toHaveLength(1)
  })

  it('keeps the language that the reset reports after navigation', async () => {
    // given
    mockApi(respondToLanguageReset({ stored: 'EN' }))
    viewport(DESKTOP_WIDTH)
    renderApp('/settings')
    const reset = await screen.findByRole('button', { name: 'Restore default' })

    // when
    fireEvent.click(reset)

    // then
    expect(await screen.findByRole('heading', { level: 1, name: 'Ustawienia' })).toBeTruthy()
    fireEvent.click(screen.getByRole('link', { name: 'Dziś' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Witaj, Anna' })).toBeTruthy()
  })
})
