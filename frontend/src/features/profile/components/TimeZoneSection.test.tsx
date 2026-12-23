import { MantineProvider } from '@mantine/core'
import { QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { createQueryClient } from '../../../app/queryClient'
import { Language } from '../../../shared/i18n/language'
import { apiKey, mockApi, restoreApi } from '../../../test/apiAdapter'
import type { ApiReply } from '../../../test/apiAdapter'
import { renderWithProviders } from '../../../test/providers'
import type { TimeZoneSectionProps } from '../model'
import { RegionalPreferencesCard } from './RegionalPreferencesCard'
import { TimeZoneSection } from './TimeZoneSection'

const LANGUAGE_PATH = ['', 'api', 'v1', 'profile', 'language'].join('/')
const TIME_ZONE_PATH = ['', 'api', 'v1', 'profile', 'timezone'].join('/')
const RESET_LABEL = 'Przywróć domyślne'
const SAVE_LABEL = 'Zapisz zmiany'

function renderTimeZone(overrides: Partial<TimeZoneSectionProps> = {}) {
  const onSave = vi.fn()
  const onReset = vi.fn()
  const result = renderWithProviders(
    <TimeZoneSection
      value="Europe/Warsaw"
      effectiveZone="Europe/Warsaw"
      hasOwnZone={false}
      onSave={onSave}
      onReset={onReset}
      {...overrides}
    />,
  )

  return { ...result, onSave, onReset }
}

function zoneInput(): HTMLInputElement {
  // The time zone section holds the only combobox; Mantine gives the input that role.
  return screen.getByRole<HTMLInputElement>('combobox')
}

// Types a supported zone name; the suggestion list belongs to Mantine and is not under test.
async function pickVienna(): Promise<void> {
  await screen.findByRole('combobox')
  fireEvent.change(zoneInput(), { target: { value: 'Europe/Vienna' } })
}

function renderRegionalPreferences(reply: ApiReply): void {
  mockApi((request) => {
    const key = apiKey(request.method, request.url)

    if (key === apiKey('PUT', TIME_ZONE_PATH)) {
      return reply
    }

    if (key === apiKey('GET', LANGUAGE_PATH)) {
      return { status: 200, data: { effectiveLanguage: 'PL', language: null } }
    }

    return { status: 200, data: { effectiveZone: 'Europe/Warsaw', zone: null } }
  })
  render(
    <MantineProvider>
      <QueryClientProvider client={createQueryClient()}>
        <RegionalPreferencesCard />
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

describe('TimeZoneSection default value', () => {
  it('shows the effective zone without a reset action for the instance default', () => {
    renderTimeZone()

    expect(screen.getAllByText(/Europe\/Warsaw/).length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: RESET_LABEL })).toBeNull()
  })

  it('offers the reset action for a personal choice and reports it', () => {
    const { onReset } = renderTimeZone({
      value: 'Europe/Berlin',
      effectiveZone: 'Europe/Berlin',
      hasOwnZone: true,
    })

    fireEvent.click(screen.getByRole('button', { name: RESET_LABEL }))

    expect(onReset).toHaveBeenCalledTimes(1)
  })
})

describe('TimeZoneSection draft', () => {
  it('keeps the picked zone as a draft until the save button is pressed', async () => {
    const { onSave } = renderTimeZone()

    await pickVienna()
    expect(zoneInput().value).toBe('Europe/Vienna')
    expect(onSave).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: SAVE_LABEL }))
    expect(onSave).toHaveBeenCalledWith('Europe/Vienna')
  })

  it('restores the confirmed value when the draft is cancelled', async () => {
    renderTimeZone()

    await pickVienna()
    fireEvent.click(screen.getByRole('button', { name: 'Anuluj' }))

    expect(zoneInput().value).toBe('Europe/Warsaw')
  })

  it('does not allow saving a typed zone outside the supported list', () => {
    const { onSave } = renderTimeZone()

    fireEvent.change(zoneInput(), { target: { value: 'Mars/Base' } })

    expect(screen.getByRole<HTMLButtonElement>('button', { name: SAVE_LABEL }).disabled).toBe(true)
    expect(onSave).not.toHaveBeenCalled()
  })

  it('shows the server error next to the field', () => {
    renderTimeZone({ error: 'Nieznana strefa czasowa.' })

    expect(zoneInput().getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByText('Nieznana strefa czasowa.')).toBeTruthy()
  })
})

describe('TimeZoneSection save failure', () => {
  it('restores the confirmed zone and shows the save error after a failed save', async () => {
    renderRegionalPreferences({ status: 500, data: { code: 'internal_error' } })

    await pickVienna()
    fireEvent.click(await screen.findByRole('button', { name: SAVE_LABEL }))

    await waitFor(() => {
      expect(zoneInput().value).toBe('Europe/Warsaw')
    })
    expect(await screen.findByRole('alert')).toBeTruthy()
  })

  it('keeps the rejected draft and marks the field as invalid', async () => {
    renderRegionalPreferences({
      status: 400,
      data: {
        code: 'validation_failed',
        errors: [{ pointer: '/zone', code: 'valid_time_zone', params: {} }],
      },
    })

    await pickVienna()
    fireEvent.click(await screen.findByRole('button', { name: SAVE_LABEL }))

    await waitFor(() => {
      expect(zoneInput().getAttribute('aria-invalid')).toBe('true')
    })
    expect(zoneInput().value).toBe('Europe/Vienna')
  })
})
