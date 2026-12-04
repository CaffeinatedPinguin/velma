import { QueryClientProvider } from '@tanstack/react-query'
import { cleanup, renderHook, screen, waitFor } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../../app/i18n'
import { createQueryClient } from '../../app/queryClient'
import { Language } from '../../shared/i18n/language'
import { RoutePath } from '../../shared/routing/paths'
import { apiKey, mockApi, restoreApi } from '../../test/apiAdapter'
import type { ApiResponder } from '../../test/apiAdapter'
import { renderApp } from '../../test/renderApp'
import type { ProfileLanguageCode } from './model'
import { useProfileLanguage } from './useProfileLanguage'

const ME_PATH = ['', 'api', 'v1', 'me'].join('/')
const LANGUAGE_PATH = ['', 'api', 'v1', 'profile', 'language'].join('/')
const TIME_ZONE_PATH = ['', 'api', 'v1', 'profile', 'timezone'].join('/')
const SESSIONS_PATH = ['', 'api', 'v1', 'me', 'sessions'].join('/')

function profileResponder(language: ProfileLanguageCode): ApiResponder {
  return (request) => {
    const key = apiKey(request.method, request.url)
    if (key === apiKey('GET', ME_PATH)) {
      return {
        status: 200,
        data: {
          id: '3f1d1c4e-0000-4000-8000-000000000001',
          displayName: 'Anna',
          loginMethod: 'LOCAL',
          timeZone: 'Europe/Warsaw',
          language,
        },
      }
    }
    if (key === apiKey('GET', LANGUAGE_PATH)) {
      return { status: 200, data: { effectiveLanguage: language, language: null } }
    }
    if (key === apiKey('GET', TIME_ZONE_PATH)) {
      return { status: 200, data: { effectiveZone: 'Europe/Warsaw', zone: null } }
    }
    if (key === apiKey('GET', SESSIONS_PATH)) {
      return { status: 200, data: [] }
    }
    return { status: 200, data: {} }
  }
}

function renderLanguage(initial: ProfileLanguageCode | undefined) {
  const queryClient = createQueryClient()
  return renderHook(
    ({ language }: { readonly language: ProfileLanguageCode | undefined }) => {
      useProfileLanguage(language)
    },
    {
      initialProps: { language: initial },
      wrapper: ({ children }: { readonly children: ReactNode }): ReactElement => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      ),
    },
  )
}

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
  restoreApi()
})

describe('useProfileLanguage', () => {
  it('switches the interface to the language of the signed-in person', async () => {
    const { rerender } = renderLanguage('EN')

    await waitFor(() => {
      expect(i18n.resolvedLanguage).toBe(Language.EN)
    })
    rerender({ language: 'PL' })
    await waitFor(() => {
      expect(i18n.resolvedLanguage).toBe(Language.PL)
    })
  })

  it('leaves the interface language alone while nobody is signed in', () => {
    renderLanguage(undefined)

    expect(i18n.resolvedLanguage).toBe(Language.PL)
  })
})

describe('settings route', () => {
  it('renders the profile section at the settings path', async () => {
    mockApi(profileResponder('PL'))
    renderApp(RoutePath.SETTINGS)

    expect(await screen.findByRole('heading', { name: 'Profil' })).toBeTruthy()
    const input = await screen.findByRole<HTMLInputElement>('combobox')
    expect(input.value).toBe('Europe/Warsaw')
    expect(screen.getByRole('button', { name: 'Zapisz zmiany' })).toBeTruthy()
  })
})
