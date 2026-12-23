import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../../app/i18n'
import { Language } from '../../shared/i18n/language'
import { apiKey, mockApi, restoreApi } from '../../test/apiAdapter'
import type { ApiReply, ApiResponder, ApiRequest } from '../../test/apiAdapter'
import { renderApp } from '../../test/renderApp'

const ME_PATH = ['', 'api', 'v1', 'me'].join('/')
const SESSIONS_PATH = ['', 'api', 'v1', 'me', 'sessions'].join('/')
const OTHER_SESSION_PATH = `${SESSIONS_PATH}/other`
const LANGUAGE_PATH = ['', 'api', 'v1', 'profile', 'language'].join('/')
const TIME_ZONE_PATH = ['', 'api', 'v1', 'profile', 'timezone'].join('/')

const PERSON = {
  id: '3f1d1c4e-0000-4000-8000-000000000001',
  displayName: 'Anna',
  loginMethod: 'LOCAL',
  mustChangePassword: false,
  timeZone: 'Europe/Warsaw',
  language: 'PL',
}

const CURRENT_SESSION = {
  id: 'current',
  createdAt: '2026-01-02T03:04:00Z',
  lastUsedAt: '2026-01-02T05:06:00Z',
  ipAddress: '203.0.113.10',
  userAgent: 'Firefox · Windows',
  current: true,
}

const OTHER_SESSION = {
  id: 'other',
  createdAt: '2026-01-01T09:00:00Z',
  lastUsedAt: '2026-01-02T04:00:00Z',
  ipAddress: '198.51.100.7',
  userAgent: 'Aplikacja · Android',
  current: false,
}

function sessionsRequests(requests: readonly ApiRequest[]): number {
  const listRequests = requests.filter(
    (request) => request.method === 'GET' && request.url === SESSIONS_PATH,
  )

  return listRequests.length
}

function hasRequest(requests: readonly ApiRequest[], method: string, url: string): boolean {
  return requests.some((request) => request.method === method && request.url === url)
}

function respondWith(replies: Readonly<Record<string, ApiReply>> = {}): ApiResponder {
  return (request) => {
    const key = apiKey(request.method, request.url)
    const reply = replies[key]

    if (reply !== undefined) {
      return reply
    }

    if (key === apiKey('GET', ME_PATH)) {
      return { status: 200, data: PERSON }
    }

    if (key === apiKey('GET', SESSIONS_PATH)) {
      return { status: 200, data: [CURRENT_SESSION, OTHER_SESSION] }
    }

    if (key === apiKey('GET', LANGUAGE_PATH)) {
      return { status: 200, data: { effectiveLanguage: 'PL', language: null } }
    }

    if (key === apiKey('GET', TIME_ZONE_PATH)) {
      return { status: 200, data: { effectiveZone: 'Europe/Warsaw', zone: null } }
    }

    return { status: 204 }
  }
}

async function renderSessions(): Promise<ApiRequest[]> {
  const requests = mockApi(respondWith())

  renderApp('/settings')
  expect(await screen.findByText('Firefox · Windows')).toBeTruthy()

  return requests
}

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
  restoreApi()
})

describe('session list', () => {
  it('loads the sessions and marks the current one', async () => {
    const requests = await renderSessions()

    expect(screen.getByText('Firefox · Windows')).toBeTruthy()
    expect(screen.getByText('Aplikacja · Android')).toBeTruthy()
    expect(screen.getByText('ta sesja')).toBeTruthy()
    expect(sessionsRequests(requests)).toBe(1)
  })
})

describe('ending one session', () => {
  it('calls the revoke operation and refreshes the list', async () => {
    const requests = await renderSessions()

    fireEvent.click(screen.getByRole('button', { name: 'Zakończ sesję' }))

    await waitFor(() => {
      expect(hasRequest(requests, 'DELETE', OTHER_SESSION_PATH)).toBe(true)
      expect(sessionsRequests(requests)).toBeGreaterThanOrEqual(2)
    })
  })
})

describe('ending the other sessions', () => {
  it('calls the revoke-all operation and refreshes the list', async () => {
    const requests = await renderSessions()

    fireEvent.click(screen.getByRole('button', { name: 'Wyloguj pozostałe sesje' }))

    await waitFor(() => {
      expect(hasRequest(requests, 'DELETE', SESSIONS_PATH)).toBe(true)
      expect(sessionsRequests(requests)).toBeGreaterThanOrEqual(2)
    })
  })
})
