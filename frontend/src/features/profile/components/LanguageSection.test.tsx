import { MantineProvider } from '@mantine/core'
import { QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { AxiosAdapter } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { createQueryClient } from '../../../app/queryClient'
import { serverClient } from '../../../shared/api'
import { Language } from '../../../shared/i18n/language'
import { apiKey, mockApi, restoreApi } from '../../../test/apiAdapter'
import type { ApiReply, ApiResponder } from '../../../test/apiAdapter'
import { renderWithProviders } from '../../../test/providers'
import type { LanguageSectionProps } from '../model'
import { LanguageSection } from './LanguageSection'
import { LanguageThemeCard } from './LanguageThemeCard'

const LANGUAGE_PATH = ['', 'api', 'v1', 'profile', 'language'].join('/')

function radio(name: string): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>('radio', { name })
}

function renderLanguage(overrides: Partial<LanguageSectionProps> = {}) {
  const onSelect = vi.fn()
  const onReset = vi.fn()
  const result = renderWithProviders(
    <LanguageSection
      selected={Language.PL}
      defaultLanguage={Language.PL}
      hasOwnChoice={false}
      onSelect={onSelect}
      onReset={onReset}
      {...overrides}
    />,
  )
  return { ...result, onSelect, onReset }
}

function respondWith(replies: Readonly<Record<string, ApiReply>> = {}): ApiResponder {
  return (request) => {
    const reply = replies[apiKey(request.method, request.url)]
    if (reply !== undefined) {
      return reply
    }
    if (apiKey(request.method, request.url) === apiKey('GET', LANGUAGE_PATH)) {
      return { status: 200, data: { effectiveLanguage: 'PL', language: 'PL' } }
    }
    return {
      status: 200,
      data: { effectiveZone: 'Europe/Warsaw', zone: null },
    }
  }
}

function renderLanguageTheme(respond: ApiResponder): ReturnType<typeof render> {
  mockApi(respond)
  return render(
    <MantineProvider>
      <QueryClientProvider client={createQueryClient()}>
        <LanguageThemeCard />
      </QueryClientProvider>
    </MantineProvider>,
  )
}

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
  restoreApi()
})

describe('LanguageSection options', () => {
  it('shows both languages with the active one checked', () => {
    renderLanguage()

    expect(radio('Polski').checked).toBe(true)
    expect(radio('English').checked).toBe(false)
    expect(screen.getByText('Domyślnie: język przeglądarki (Polski)')).toBeTruthy()
  })

  it('asks for the chosen language', () => {
    const { onSelect } = renderLanguage()

    fireEvent.click(radio('English'))

    expect(onSelect).toHaveBeenCalledWith(Language.EN)
  })
})

describe('LanguageSection pending save', () => {
  it('disables every option and the reset action while a save is pending', () => {
    renderLanguage({ hasOwnChoice: true, disabled: true })

    const reset = screen.getByRole('button', { name: 'Przywróć domyślne' })
    expect(radio('Polski').disabled).toBe(true)
    expect(radio('English').disabled).toBe(true)
    expect(reset.hasAttribute('disabled')).toBe(true)
  })
})

describe('LanguageSection reset', () => {
  it('offers the reset action only for a personal choice', () => {
    const withChoice = renderLanguage({ hasOwnChoice: true })

    fireEvent.click(screen.getByRole('button', { name: 'Przywróć domyślne' }))
    expect(withChoice.onReset).toHaveBeenCalledTimes(1)

    cleanup()
    renderLanguage()
    expect(screen.queryByRole('button', { name: 'Przywróć domyślne' })).toBeNull()
  })
})

describe('LanguageThemeCard save error', () => {
  it('shows a translated message when saving the language fails', async () => {
    renderLanguageTheme(respondWith({ [apiKey('PUT', LANGUAGE_PATH)]: { status: 500 } }))

    fireEvent.click(await screen.findByRole('radio', { name: 'English' }))

    expect(await screen.findByText('Nie udało się zapisać zmian. Spróbuj ponownie.')).toBeTruthy()
  })
})

describe('LanguageThemeCard pending language save', () => {
  it('disables the language options until the save settles', async () => {
    mockApi(respondWith())
    const baseAdapter = serverClient.defaults.adapter
    if (typeof baseAdapter !== 'function') {
      throw new Error('missing adapter')
    }
    const adapter: AxiosAdapter = (config) => {
      if (config.method === 'put' && config.url === LANGUAGE_PATH) {
        return new Promise<never>(() => undefined)
      }
      return baseAdapter(config)
    }
    serverClient.defaults.adapter = adapter
    render(
      <MantineProvider>
        <QueryClientProvider client={createQueryClient()}>
          <LanguageThemeCard />
        </QueryClientProvider>
      </MantineProvider>,
    )

    fireEvent.click(await screen.findByRole('radio', { name: 'English' }))

    await waitFor(() => {
      expect(radio('English').disabled).toBe(true)
    })
    const reset = screen.getByRole('button', { name: 'Przywróć domyślne' })
    expect(radio('Polski').disabled).toBe(true)
    expect(reset.hasAttribute('disabled')).toBe(true)
  })
})
