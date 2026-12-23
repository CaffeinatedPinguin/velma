import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../app/i18n'
import type { GetLanguageResponse } from '../shared/api/generated/types'
import { operationPath } from '../shared/api'
import { Language } from '../shared/i18n/language'
import { apiKey, mockApi, restoreApi } from '../test/apiAdapter'
import type { ApiRequest, ApiResponder } from '../test/apiAdapter'
import { renderApp } from '../test/renderApp'
import { OCCURRENCES_PATH, TASKS_PATH, taskPage } from '../test/tasksApi'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../test/viewport'

const ME_PATH = operationPath('getMe', {})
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

const SESSION = {
  id: 'current',
  createdAt: '2026-01-02T03:04:00Z',
  lastUsedAt: '2026-01-02T05:06:00Z',
  ipAddress: '203.0.113.10',
  userAgent: 'Firefox · Windows',
  current: true,
}

const LOGIN_METHOD = { LOCAL: 'LOCAL', OIDC: 'OIDC' } as const

type LoginMethod = (typeof LOGIN_METHOD)[keyof typeof LOGIN_METHOD]

function respondWith(loginMethod: LoginMethod = LOGIN_METHOD.LOCAL): ApiResponder {
  return (request) => {
    const key = apiKey(request.method, request.url)

    if (key === apiKey('GET', ME_PATH)) {
      return { status: 200, data: { ...PERSON, loginMethod } }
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

    if (key === apiKey('GET', TASKS_PATH)) {
      return { status: 200, data: taskPage([]) }
    }

    if (key === apiKey('GET', OCCURRENCES_PATH)) {
      return { status: 200, data: [] }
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

interface PhoneChangeState {
  language: GetLanguageResponse['effectiveLanguage']
  zone: string
}

type PhoneLanguage = PhoneChangeState['language']

// The server confirms every change, so the invalidated queries report the new
// zone and language; `me` carries the language the shell applies.
function respondToPhoneChanges(state: PhoneChangeState): ApiResponder {
  return (request) => {
    const key = apiKey(request.method, request.url)

    if (key === apiKey('GET', ME_PATH)) {
      return { status: 200, data: { ...PERSON, language: state.language, timeZone: state.zone } }
    }

    if (key === apiKey('GET', LANGUAGE_PATH)) {
      return { status: 200, data: { effectiveLanguage: state.language, language: state.language } }
    }

    if (key === apiKey('GET', TIME_ZONE_PATH)) {
      return { status: 200, data: { effectiveZone: state.zone, zone: state.zone } }
    }

    if (key === apiKey('PUT', TIME_ZONE_PATH)) {
      state.zone = (JSON.parse(String(request.data)) as { zone: string }).zone

      return { status: 200, data: { effectiveZone: state.zone, zone: state.zone } }
    }

    if (key === apiKey('PUT', LANGUAGE_PATH)) {
      state.language = (JSON.parse(String(request.data)) as { language: PhoneLanguage }).language

      return { status: 200, data: { effectiveLanguage: state.language, language: state.language } }
    }

    return respondWith()(request)
  }
}

function expectPut(requests: readonly ApiRequest[], url: string, body: object): void {
  expect(requests).toContainEqual(
    expect.objectContaining({ method: 'PUT', url, data: JSON.stringify(body) }),
  )
}

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
  restoreApi()
  viewport(DESKTOP_WIDTH)
})

async function expectSettingsSections(): Promise<void> {
  expect(await screen.findByRole('heading', { level: 1, name: 'Ustawienia' })).toBeTruthy()
  for (const name of ['Profil', 'Preferencje regionalne', 'Język i motyw', 'Moje sesje']) {
    expect(screen.getByRole('heading', { level: 2, name })).toBeTruthy()
  }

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
    mockApi(respondWith())
    renderApp('/settings')

    await expectSettingsSections()
    expect(screen.getByRole('heading', { level: 2, name: 'Zmień hasło' })).toBeTruthy()
  })

  it('does not show local password controls for SSO accounts', async () => {
    mockApi(respondWith(LOGIN_METHOD.OIDC))
    renderApp('/settings')

    expect(await screen.findByRole('heading', { level: 1, name: 'Ustawienia' })).toBeTruthy()
    expect(screen.queryByRole('heading', { level: 2, name: 'Zmień hasło' })).toBeNull()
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
    // "Dziś" now navigates to the day screen; its Polish heading proves the
    // language chosen by the reset still drives the interface after leaving.
    expect(await screen.findByRole('heading', { level: 1, name: 'Dziś' })).toBeTruthy()
  })
})

describe('settings screen on the phone', () => {
  it('saves the time zone and the language from the phone layout', async () => {
    // given
    const state: PhoneChangeState = { language: 'PL', zone: 'Europe/Warsaw' }
    const requests = mockApi(respondToPhoneChanges(state))

    viewport(PHONE_WIDTH)
    renderApp('/settings')
    expect(await screen.findByRole('button', { name: 'Więcej' })).toBeTruthy()

    // when the zone changes
    const zone = await screen.findByRole<HTMLInputElement>('combobox')

    fireEvent.change(zone, { target: { value: 'Europe/Vienna' } })
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }))

    // then the phone saves the new zone
    await waitFor(() => {
      expectPut(requests, TIME_ZONE_PATH, { zone: 'Europe/Vienna' })
    })

    // when the language changes
    fireEvent.click(await screen.findByRole('radio', { name: 'English' }))

    // then the phone saves it and the interface follows
    await waitFor(() => {
      expectPut(requests, LANGUAGE_PATH, { language: 'EN' })
    })
    expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: 'Language and theme' })).toBeTruthy()
  })
})
