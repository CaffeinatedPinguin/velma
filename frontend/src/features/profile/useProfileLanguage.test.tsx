import { QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, renderHook, screen, waitFor } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../../app/i18n'
import { createQueryClient } from '../../app/queryClient'
import { Language } from '../../shared/i18n/language'
import { RoutePath } from '../../shared/routing/paths'
import { apiKey, mockApi, restoreApi } from '../../test/apiAdapter'
import type { ApiReply, ApiResponder, ApiRequest } from '../../test/apiAdapter'
import { renderApp } from '../../test/renderApp'
import type { ProfileLanguageCode } from './model'
import { useProfileLanguage } from './useProfileLanguage'

const ME_PATH = ['', 'api', 'v1', 'me'].join('/')
const LANGUAGE_PATH = ['', 'api', 'v1', 'profile', 'language'].join('/')
const TIME_ZONE_PATH = ['', 'api', 'v1', 'profile', 'timezone'].join('/')

const PERSON = {
  id: '3f1d1c4e-0000-4000-8000-000000000001',
  displayName: 'Anna',
  loginMethod: 'LOCAL',
  language: 'PL',
  timeZone: 'Europe/Warsaw',
}

function setBrowserLanguage(language: string): void {
  Object.defineProperty(window.navigator, 'language', { configurable: true, value: language })
}

function languageResponder(stored?: ProfileLanguageCode): ApiResponder {
  return (request) => {
    const key = apiKey(request.method, request.url)
    if (key === apiKey('GET', LANGUAGE_PATH)) {
      const data =
        stored === undefined
          ? { effectiveLanguage: 'PL' }
          : { effectiveLanguage: stored, language: stored }
      return { status: 200, data }
    }
    return { status: 200, data: { effectiveLanguage: 'PL' } }
  }
}

function requestsSaving(requests: readonly ApiRequest[]): ApiRequest[] {
  return requests.filter((request) => request.method === 'PUT' && request.url === LANGUAGE_PATH)
}

function renderProfileLanguage(stored?: ProfileLanguageCode) {
  const requests = mockApi(languageResponder(stored))
  const queryClient = createQueryClient()
  const view = renderHook(
    () => {
      useProfileLanguage(true)
    },
    {
      wrapper: ({ children }: { readonly children: ReactNode }): ReactElement => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      ),
    },
  )
  return { ...view, requests }
}

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
  setBrowserLanguage('pl-PL')
})

afterEach(() => {
  cleanup()
  restoreApi()
})

describe('useProfileLanguage first sign-in', () => {
  it('saves EN and switches the interface for an English browser', async () => {
    setBrowserLanguage('en-US')
    const { requests } = renderProfileLanguage()

    await waitFor(() => {
      expect(requestsSaving(requests)).toHaveLength(1)
    })
    expect(requestsSaving(requests)[0]?.data).toBe(JSON.stringify({ language: 'EN' }))
    expect(i18n.language).toBe(Language.EN)
  })

  it('saves PL for a browser language outside Polish and English', async () => {
    setBrowserLanguage('de-DE')
    const { requests } = renderProfileLanguage()

    await waitFor(() => {
      expect(requestsSaving(requests)).toHaveLength(1)
    })
    expect(requestsSaving(requests)[0]?.data).toBe(JSON.stringify({ language: 'PL' }))
    expect(i18n.language).toBe(Language.PL)
  })
})

describe('useProfileLanguage stored choice', () => {
  it('uses the stored language without saving it again', async () => {
    const { requests } = renderProfileLanguage('EN')

    await waitFor(() => {
      expect(i18n.language).toBe(Language.EN)
    })
    expect(requestsSaving(requests)).toHaveLength(0)
  })
})

describe('useProfileLanguage after sign-out', () => {
  it('bootstraps the language again for the next person', async () => {
    let reads = 0
    mockApi((request) => {
      const key = apiKey(request.method, request.url)
      if (key === apiKey('GET', LANGUAGE_PATH)) {
        reads += 1
        const language: ProfileLanguageCode = reads === 1 ? 'PL' : 'EN'
        return { status: 200, data: { effectiveLanguage: language, language } }
      }
      return { status: 204 }
    })
    const queryClient = createQueryClient()
    const wrapper = ({ children }: { readonly children: ReactNode }): ReactElement => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
    const { rerender } = renderHook(
      ({ enabled }: { readonly enabled: boolean }) => {
        useProfileLanguage(enabled)
      },
      { wrapper, initialProps: { enabled: true } },
    )

    await waitFor(() => {
      expect(reads).toBe(1)
    })
    rerender({ enabled: false })
    act(() => {
      queryClient.clear()
    })
    rerender({ enabled: true })

    await waitFor(() => {
      expect(i18n.language).toBe(Language.EN)
    })
    expect(reads).toBe(2)
  })
})

describe('useProfileLanguage save failure', () => {
  it('keeps the local language and does not retry the save', async () => {
    setBrowserLanguage('en-US')
    const failure: ApiReply = { status: 500, data: { status: 500 } }
    const requests = mockApi((request) => {
      const key = apiKey(request.method, request.url)
      if (key === apiKey('PUT', LANGUAGE_PATH)) {
        return failure
      }
      return { status: 200, data: { effectiveLanguage: 'PL' } }
    })
    const queryClient = createQueryClient()
    renderHook(
      () => {
        useProfileLanguage(true)
      },
      {
        wrapper: ({ children }: { readonly children: ReactNode }): ReactElement => (
          <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        ),
      },
    )

    await waitFor(() => {
      expect(requestsSaving(requests)).toHaveLength(1)
    })
    expect(i18n.language).toBe(Language.EN)
    expect(requestsSaving(requests)).toHaveLength(1)
  })
})

function profileResponder(): ApiResponder {
  return (request) => {
    const key = apiKey(request.method, request.url)
    if (key === apiKey('GET', ME_PATH)) {
      return { status: 200, data: PERSON }
    }
    if (key === apiKey('GET', LANGUAGE_PATH)) {
      return { status: 200, data: { effectiveLanguage: 'PL' } }
    }
    if (key === apiKey('GET', TIME_ZONE_PATH)) {
      return {
        status: 200,
        data: { effectiveZone: 'Europe/Warsaw', zone: 'Europe/Warsaw', source: 'DEFAULT' },
      }
    }
    return { status: 204 }
  }
}

describe('profile route', () => {
  it('renders the profile screen at the settings profile path', async () => {
    setBrowserLanguage('pl-PL')
    mockApi(profileResponder())
    renderApp(RoutePath.PROFILE)

    expect(await screen.findByRole('heading', { name: 'Profil' })).toBeTruthy()
    const input = await screen.findByLabelText<HTMLInputElement>('Strefa czasowa')
    expect(input.value).toBe('Europe/Warsaw')
    expect(screen.getByRole('button', { name: 'Zapisz zmiany' })).toBeTruthy()
  })
})

describe('root language bootstrap', () => {
  it('saves and applies the browser language for a person without a stored one', async () => {
    setBrowserLanguage('en-US')
    const requests = mockApi(profileResponder())
    renderApp(RoutePath.PROFILE)

    await waitFor(() => {
      expect(requestsSaving(requests)).toHaveLength(1)
    })
    expect(requestsSaving(requests)[0]?.data).toBe(JSON.stringify({ language: 'EN' }))
    expect(i18n.language).toBe(Language.EN)
    expect(await screen.findByLabelText('Time zone')).toBeTruthy()
  })
})
