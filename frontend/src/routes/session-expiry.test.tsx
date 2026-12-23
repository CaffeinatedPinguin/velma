import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../app/i18n'
import { Language } from '../shared/i18n/language'
import { apiKey, mockApi, restoreApi } from '../test/apiAdapter'
import type { ApiReply, ApiResponder } from '../test/apiAdapter'
import { renderApp } from '../test/renderApp'

const ME_PATH = ['', 'api', 'v1', 'me'].join('/')
const OPTIONS_PATH = ['', 'api', 'v1', 'auth', 'options'].join('/')
const LOGIN_PATH = ['', 'api', 'v1', 'auth', 'login'].join('/')
const LANGUAGE_PATH = ['', 'api', 'v1', 'profile', 'language'].join('/')
const TIME_ZONE_PATH = ['', 'api', 'v1', 'profile', 'timezone'].join('/')
const SESSIONS_PATH = ['', 'api', 'v1', 'me', 'sessions'].join('/')
const PAYMENT_SETTINGS_PATH = ['', 'api', 'v1', 'payments', 'settings'].join('/')
const OTHER_SESSION_PATH = `${SESSIONS_PATH}/other`

const PERSON = {
  id: '3f1d1c4e-0000-4000-8000-000000000001',
  displayName: 'Anna',
  loginMethod: 'LOCAL',
  mustChangePassword: false,
  timeZone: 'Europe/Warsaw',
  language: 'PL',
}

const OTHER_PERSON = {
  ...PERSON,
  displayName: 'Borys',
}

const OTHER_SESSION = {
  id: 'other',
  createdAt: '2026-01-01T09:00:00Z',
  lastUsedAt: '2026-01-02T04:00:00Z',
  ipAddress: '198.51.100.7',
  userAgent: 'Aplikacja · Android',
  current: false,
}

const LANGUAGE_REPLY: ApiReply = {
  status: 200,
  data: { effectiveLanguage: 'PL', language: null },
}

const TIME_ZONE_REPLY: ApiReply = {
  status: 200,
  data: { effectiveZone: 'Europe/Warsaw', zone: null },
}

// The payment reminders card of Settings loads its own settings; an empty reply
// would show its retry button next to the profile one.
const PAYMENT_SETTINGS_REPLY: ApiReply = {
  status: 200,
  data: {
    dueSoon: { enabled: false, days: 3 },
    missingInvoice: { enabled: false, days: 7 },
    serviceEnd: { enabled: false, days: 14 },
    cardExpiry: { enabled: false, days: 14 },
  },
}

const COMMON_REPLIES: Readonly<Record<string, ApiReply>> = {
  [apiKey('GET', PAYMENT_SETTINGS_PATH)]: PAYMENT_SETTINGS_REPLY,
  [apiKey('GET', LANGUAGE_PATH)]: LANGUAGE_REPLY,
  [apiKey('GET', TIME_ZONE_PATH)]: TIME_ZONE_REPLY,
}

const SECOND_PERSON_REPLIES: Readonly<Record<string, ApiReply>> = {
  [apiKey('GET', OPTIONS_PATH)]: { status: 200, data: { local: true, oidc: false } },
  [apiKey('DELETE', OTHER_SESSION_PATH)]: { status: 401, data: { status: 401 } },
}

function respondWith(replies: Readonly<Record<string, ApiReply>> = {}): ApiResponder {
  return (request) => {
    const key = apiKey(request.method, request.url)
    const reply = replies[key] ?? COMMON_REPLIES[key]

    if (reply !== undefined) {
      return reply
    }

    if (key === apiKey('GET', ME_PATH)) {
      return { status: 200, data: PERSON }
    }

    return { status: 200, data: [] }
  }
}

function profileExpiryResponder(): ApiResponder {
  let meCalls = 0

  return (request) => {
    const key = apiKey(request.method, request.url)

    if (key === apiKey('GET', ME_PATH)) {
      meCalls += 1
      if (meCalls === 1) {
        return { status: 200, data: PERSON }
      }

      if (meCalls === 2) {
        return { status: 500, data: { status: 500 } }
      }

      return { status: 401, data: { status: 401 } }
    }

    const common = COMMON_REPLIES[key]

    if (common !== undefined) {
      return common
    }

    return { status: 200, data: [] }
  }
}

function secondPersonResponder(): ApiResponder {
  let signedInAsSecond = false

  return (request) => {
    const key = apiKey(request.method, request.url)

    if (key === apiKey('GET', ME_PATH)) {
      return { status: 200, data: signedInAsSecond ? OTHER_PERSON : PERSON }
    }

    if (key === apiKey('GET', SESSIONS_PATH)) {
      // The second person's list fails so the test can prove the first
      // person's cached list is gone instead of merely refetched.
      return signedInAsSecond
        ? { status: 500, data: { status: 500 } }
        : { status: 200, data: [OTHER_SESSION] }
    }

    if (key === apiKey('POST', LOGIN_PATH)) {
      signedInAsSecond = true

      return { status: 204 }
    }

    const reply = SECOND_PERSON_REPLIES[key] ?? COMMON_REPLIES[key]

    if (reply !== undefined) {
      return reply
    }

    return { status: 204 }
  }
}

async function expectLoginRedirect(router: ReturnType<typeof renderApp>['router']): Promise<void> {
  await waitFor(() => {
    expect(router.state.location.pathname).toBe('/login')
  })
  expect(router.state.location.search).toEqual({ redirectTo: '/settings', expired: '1' })
}

async function signInAs(username: string): Promise<void> {
  fireEvent.change(await screen.findByLabelText('Login'), { target: { value: username } })
  fireEvent.change(screen.getByLabelText('Hasło'), { target: { value: 'tajne-haslo' } })
  fireEvent.click(screen.getByRole('button', { name: 'Zaloguj' }))
}

async function expectSecondPerson(): Promise<void> {
  await waitFor(() => {
    expect(screen.getByText(OTHER_PERSON.displayName)).toBeTruthy()
  })
  expect(screen.queryByText(PERSON.displayName)).toBeNull()
  expect(screen.queryByText(OTHER_SESSION.userAgent)).toBeNull()
}

async function expectSecondPersonInCache(
  queryClient: ReturnType<typeof renderApp>['queryClient'],
): Promise<void> {
  await waitFor(() => {
    const cached = JSON.stringify(
      queryClient
        .getQueryCache()
        .getAll()
        .map((query) => query.state.data),
    )

    expect(cached).not.toContain(PERSON.displayName)
    expect(cached).not.toContain(OTHER_SESSION.userAgent)
    expect(cached).toContain(OTHER_PERSON.displayName)
  })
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

  it('sends a profile retry to the login screen once the session expired', async () => {
    mockApi(profileExpiryResponder())
    const { router } = renderApp('/settings')

    // The guard's probe succeeded and the page's own `me` refetch failed; the
    // retry is an ordinary page query and must go through the central handler.
    fireEvent.click(await screen.findByRole('button', { name: 'Spróbuj ponownie' }))

    await expectLoginRedirect(router)
  })
})

describe('signing in as another person after expiry', () => {
  it('drops the previous person from the query cache and the settings screen', async () => {
    mockApi(secondPersonResponder())
    const { router, queryClient } = renderApp('/settings')

    expect(await screen.findByText(PERSON.displayName)).toBeTruthy()
    expect(await screen.findByText(OTHER_SESSION.userAgent)).toBeTruthy()

    // The session ends while the settings page is open, then the next person
    // signs in in the same tab without a full reload.
    fireEvent.click(screen.getByRole('button', { name: 'Zakończ sesję' }))
    await expectLoginRedirect(router)
    await signInAs('borys')

    await expectSecondPerson()
    await expectSecondPersonInCache(queryClient)
  })
})
