import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../app/i18n'
import { Language } from '../../shared/i18n/language'
import { apiKey, clearXsrfCookie, mockApi, restoreApi, setXsrfCookie } from '../../test/apiAdapter'
import type { ApiReply, ApiResponder } from '../../test/apiAdapter'
import { person } from '../../test/personSession'
import { renderApp } from '../../test/renderApp'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../test/viewport'
import { resources as authTexts } from './i18n'
import { leaveApp } from './leaveApp'

// jsdom cannot replace window.location, so the test watches the only exit from the application.
vi.mock('./leaveApp', () => ({ leaveApp: vi.fn() }))

const OPTIONS_PATH = ['', 'api', 'v1', 'auth', 'options'].join('/')
const ME_PATH = ['', 'api', 'v1', 'me'].join('/')
const LOGIN_PATH = ['', 'api', 'v1', 'auth', 'login'].join('/')
const LOGOUT_PATH = '/logout'
const OIDC_URL = '/oauth2/authorization/oidc?redirectTo=%2Fnotes'

function respondWith(replies: Readonly<Record<string, ApiReply>> = {}): ApiResponder {
  return (request) => {
    const key = apiKey(request.method, request.url)
    const reply = replies[key]

    if (reply !== undefined) {
      return reply
    }

    if (key === apiKey('GET', OPTIONS_PATH)) {
      return { status: 200, data: { local: true, oidc: true } }
    }

    if (key === apiKey('GET', ME_PATH)) {
      return { status: 200, data: person() }
    }

    return { status: 204 }
  }
}

async function submitLocalLogin(): Promise<void> {
  fireEvent.change(await screen.findByLabelText('Login'), { target: { value: 'anna' } })
  fireEvent.change(screen.getByLabelText('Hasło'), { target: { value: 'tajne-haslo' } })
  fireEvent.click(screen.getByRole('button', { name: 'Zaloguj' }))
}

async function expectFallbackRedirect(redirect: string): Promise<void> {
  mockApi(respondWith())
  const { router } = renderApp(`/login?redirectTo=${encodeURIComponent(redirect)}`)

  await submitLocalLogin()

  await waitFor(() => {
    expect(router.state.location.pathname).toBe('/today')
  })
}

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
  clearXsrfCookie()
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
  clearXsrfCookie()
  viewport(DESKTOP_WIDTH)
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('local sign-in redirect', () => {
  it('navigates to the sanitized redirect target after success', async () => {
    const requests = mockApi(respondWith())
    const { router } = renderApp('/login?redirectTo=%2Fnotes')

    await submitLocalLogin()

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/notes')
    })
    const login = requests.find((request) => request.url === LOGIN_PATH)

    expect(login?.method).toBe('POST')
    expect(login?.data).toBe(JSON.stringify({ username: 'anna', password: 'tajne-haslo' }))
  })

  it('falls back to / for a protocol-relative redirect', async () => {
    await expectFallbackRedirect('//evil.example')
  })

  it('falls back to / for an absolute redirect', async () => {
    await expectFallbackRedirect('https://evil.example')
  })
})

describe('local sign-in failure', () => {
  it('shows the invalid credentials message without leaving the login route', async () => {
    const failure: Record<string, ApiReply> = {
      [apiKey('POST', LOGIN_PATH)]: { status: 401, data: { status: 401 } },
    }

    mockApi(respondWith(failure))
    const { router } = renderApp('/login')

    await submitLocalLogin()

    expect(await screen.findByText('Nieprawidłowy login lub hasło.')).toBeTruthy()
    expect(router.state.location.pathname).toBe('/login')
  })

  it('shows the generic server error for a non-401 failure', async () => {
    const failure: Record<string, ApiReply> = {
      [apiKey('POST', LOGIN_PATH)]: { status: 500, data: { status: 500 } },
    }

    mockApi(respondWith(failure))
    const { router } = renderApp('/login')

    await submitLocalLogin()

    expect(await screen.findByText('Nie udało się zalogować. Spróbuj ponownie.')).toBeTruthy()
    expect(router.state.location.pathname).toBe('/login')
  })
})

async function signInWhileRateLimited(): Promise<void> {
  mockApi(
    respondWith({
      [apiKey('POST', LOGIN_PATH)]: {
        status: 429,
        data: { status: 429 },
        headers: { 'retry-after': '2' },
      },
    }),
  )
  renderApp('/login')

  await submitLocalLogin()
}

describe('too many sign-in attempts', () => {
  it('names the wait, locks both methods and unlocks them when it ends', async () => {
    await signInWhileRateLimited()

    expect(await screen.findAllByText(/Spróbuj ponownie za 2 s/)).toBeTruthy()
    const submit = screen.getByRole<HTMLButtonElement>('button', { name: 'Zaloguj' })
    const sso = screen.getByRole<HTMLButtonElement>('button', { name: 'Zaloguj przez SSO' })

    expect([submit.disabled, sso.disabled]).toEqual([true, true])
    await waitFor(
      () => {
        expect([submit.disabled, sso.disabled]).toEqual([false, false])
      },
      { timeout: 4000 },
    )
    expect(screen.queryByText(/Zbyt wiele prób/)).toBeNull()
  })
})

describe('the announcement of the wait', () => {
  it('announces the first wait once while the visible number counts down', async () => {
    await signInWhileRateLimited()

    const alert = await screen.findByRole('alert')
    const ticking = within(alert).getByText(/Spróbuj ponownie/, {
      selector: '[aria-hidden="true"]',
    })

    expect(ticking.textContent).toMatch(/Spróbuj ponownie za 2 s/)
    const announced = ticking.nextElementSibling

    expect(announced?.textContent).toMatch(/Spróbuj ponownie za 2 s/)
    await waitFor(
      () => {
        expect(ticking.textContent).toMatch(/za 1 s/)
      },
      { timeout: 4000 },
    )
    expect(announced?.textContent).toMatch(/za 2 s/)
  })
})

describe('SSO entry point', () => {
  it('sets the OIDC address with the encoded sanitized redirect', async () => {
    mockApi(respondWith())
    renderApp('/login?redirectTo=%2Fnotes')

    fireEvent.click(await screen.findByRole('button', { name: 'Zaloguj przez SSO' }))

    expect(leaveApp).toHaveBeenCalledWith(OIDC_URL)
  })
})

describe('session guard', () => {
  it('redirects an unauthenticated visitor to the login screen', async () => {
    const unauthenticated: Record<string, ApiReply> = {
      [apiKey('GET', ME_PATH)]: { status: 401, data: { status: 401 } },
    }

    mockApi(respondWith(unauthenticated))
    const { router } = renderApp('/')

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/login')
    })
    expect(router.state.location.search).toEqual({ redirectTo: '/', expired: '1' })
  })
})

describe('sign-out', () => {
  it('sends the CSRF header and lands on the logged-out screen', async () => {
    const requests = mockApi(respondWith())

    setXsrfCookie('token-123')
    const { router } = renderApp('/')

    fireEvent.click(await screen.findByRole('button', { name: 'Wyloguj' }))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/logged-out')
    })
    const logoutRequest = requests.find(
      (request) => request.method === 'POST' && request.url === LOGOUT_PATH,
    )

    expect(logoutRequest?.xsrf).toBe('token-123')
  })
})

describe('signing in after a sign-out', () => {
  it('never returns to the signed-out screen', async () => {
    mockApi(respondWith())
    const { router } = renderApp('/login?redirectTo=%2Flogged-out&expired=1')

    expect(await screen.findByRole('heading', { name: 'Sesja wygasła' })).toBeTruthy()
    await submitLocalLogin()

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/today')
    })
  })
})

describe('sign-in and sign-out on the phone', () => {
  it('signs in into the phone layout', async () => {
    viewport(PHONE_WIDTH)
    mockApi(respondWith())
    const { router } = renderApp('/login?redirectTo=%2Ftoday')

    expect(await screen.findByRole('heading', { name: 'Zaloguj się' })).toBeTruthy()
    await submitLocalLogin()

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/today')
    })
    expect(await screen.findByRole('button', { name: 'Więcej' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Ustawienia' })).toBeNull()
  })

  it('signs out from the More sheet with the CSRF header', async () => {
    viewport(PHONE_WIDTH)
    const requests = mockApi(respondWith())

    setXsrfCookie('token-123')
    const { router } = renderApp('/')

    fireEvent.click(await screen.findByRole('button', { name: 'Więcej' }))
    const sheet = await screen.findByRole('dialog', { name: 'Więcej' })

    fireEvent.click(within(sheet).getByRole('button', { name: 'Wyloguj' }))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/logged-out')
    })
    const logoutRequest = requests.find(
      (request) => request.method === 'POST' && request.url === LOGOUT_PATH,
    )

    expect(logoutRequest?.xsrf).toBe('token-123')
  })
})

describe('login options', () => {
  it('hides the local form when the server reports only OIDC', async () => {
    const oidcOnly: Record<string, ApiReply> = {
      [apiKey('GET', OPTIONS_PATH)]: { status: 200, data: { local: false, oidc: true } },
    }

    mockApi(respondWith(oidcOnly))
    renderApp('/login')

    expect(await screen.findByRole('button', { name: 'Zaloguj przez SSO' })).toBeTruthy()
    expect(screen.queryByLabelText('Login')).toBeNull()
  })
})

describe('provider failure', () => {
  it('shows the provider message when the address carries ?error', async () => {
    mockApi(respondWith())
    renderApp('/login?error')

    expect(await screen.findByText(authTexts.pl.auth.login.providerError)).toBeTruthy()
  })
})
