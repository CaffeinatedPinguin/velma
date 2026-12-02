import { QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../../app/i18n'
import { createQueryClient } from '../../app/queryClient'
import { Language } from '../../shared/i18n/language'
import { apiKey, mockApi, restoreApi } from '../../test/apiAdapter'
import type { ApiReply, ApiResponder, ApiRequest } from '../../test/apiAdapter'
import type { ProfileLanguageCode } from './model'
import { useProfileLanguage } from './useProfileLanguage'

const LANGUAGE_PATH = ['', 'api', 'v1', 'profile', 'language'].join('/')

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
