import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../app/i18n'
import { Language } from '../shared/i18n/language'
import { apiKey, mockApi, restoreApi } from '../test/apiAdapter'
import type { ApiReply, ApiResponder } from '../test/apiAdapter'
import { renderApp } from '../test/renderApp'

const ME_PATH = ['', 'api', 'v1', 'me'].join('/')
const LANGUAGE_PATH = ['', 'api', 'v1', 'profile', 'language'].join('/')
const TIME_ZONE_PATH = ['', 'api', 'v1', 'profile', 'timezone'].join('/')
const SESSIONS_PATH = ['', 'api', 'v1', 'me', 'sessions'].join('/')
const OTHER_SESSION_PATH = `${SESSIONS_PATH}/other`

const PERSON = {
  id: '3f1d1c4e-0000-4000-8000-000000000001',
  displayName: 'Anna',
  loginMethod: 'LOCAL',
  timeZone: 'Europe/Warsaw',
  language: 'PL',
}

const OTHER_SESSION = {
  id: 'other',
  createdAt: '2026-01-01T09:00:00Z',
  lastUsedAt: '2026-01-02T04:00:00Z',
  ipAddress: '198.51.100.7',
  userAgent: 'Aplikacja · Android',
  current: false,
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
    if (key === apiKey('GET', LANGUAGE_PATH)) {
      return { status: 200, data: { effectiveLanguage: 'PL', language: null } }
    }
    if (key === apiKey('GET', TIME_ZONE_PATH)) {
      return { status: 200, data: { effectiveZone: 'Europe/Warsaw', zone: null } }
    }
    return { status: 200, data: [] }
  }
}

async function expectLoginRedirect(router: ReturnType<typeof renderApp>['router']): Promise<void> {
  await waitFor(() => {
    expect(router.state.location.pathname).toBe('/login')
  })
  expect(router.state.location.search).toEqual({ redirectTo: '/settings', expired: '1' })
}

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
  restoreApi()
})

describe('expired session after a route has loaded', () => {
  it('sends a rejected query to the login screen with the current path', async () => {
    const failure: Record<string, ApiReply> = {
      [apiKey('GET', SESSIONS_PATH)]: { status: 401, data: { status: 401 } },
    }
    mockApi(respondWith(failure))
    const { router } = renderApp('/settings')

    await expectLoginRedirect(router)
  })

  it('sends a rejected mutation to the login screen with the current path', async () => {
    const failure: Record<string, ApiReply> = {
      [apiKey('GET', SESSIONS_PATH)]: { status: 200, data: [OTHER_SESSION] },
      [apiKey('DELETE', OTHER_SESSION_PATH)]: { status: 401, data: { status: 401 } },
    }
    mockApi(respondWith(failure))
    const { router } = renderApp('/settings')

    fireEvent.click(await screen.findByRole('button', { name: 'Zakończ sesję' }))

    await expectLoginRedirect(router)
  })
})
