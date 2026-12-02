import { MantineProvider } from '@mantine/core'
import { QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { createQueryClient } from '../../../app/queryClient'
import { Language } from '../../../shared/i18n/language'
import { apiKey, mockApi, restoreApi } from '../../../test/apiAdapter'
import type { ApiReply } from '../../../test/apiAdapter'
import { renderWithProviders } from '../../../test/providers'
import type { TimeZoneSectionProps } from '../model'
import { ProfileScreen } from './ProfileScreen'
import { TimeZoneSection } from './TimeZoneSection'

const LANGUAGE_PATH = ['', 'api', 'v1', 'profile', 'language'].join('/')
const TIME_ZONE_PATH = ['', 'api', 'v1', 'profile', 'timezone'].join('/')

function renderTimeZone(overrides: Partial<TimeZoneSectionProps> = {}) {
  const onSave = vi.fn()
  const onReset = vi.fn()
  const result = renderWithProviders(
    <TimeZoneSection
      value="Europe/Warsaw"
      effectiveZone="Europe/Warsaw"
      source="DEFAULT"
      onSave={onSave}
      onReset={onReset}
      {...overrides}
    />,
  )
  return { ...result, onSave, onReset }
}

function renderProfileWithZoneReply(reply: ApiReply): void {
  mockApi((request) => {
    const key = apiKey(request.method, request.url)
    if (key === apiKey('PUT', TIME_ZONE_PATH)) {
      return reply
    }
    if (key === apiKey('GET', LANGUAGE_PATH)) {
      return { status: 200, data: { effectiveLanguage: 'PL', language: 'PL' } }
    }
    return {
      status: 200,
      data: { effectiveZone: 'Europe/Warsaw', zone: 'Europe/Warsaw', source: 'DEFAULT' },
    }
  })
  render(
    <MantineProvider>
      <QueryClientProvider client={createQueryClient()}>
        <ProfileScreen />
      </QueryClientProvider>
    </MantineProvider>,
  )
}

function pickVienna(): void {
  const input = screen.getByLabelText<HTMLInputElement>('Strefa czasowa')
  fireEvent.focus(input)
  fireEvent.change(input, { target: { value: 'Vienna' } })
  fireEvent.click(screen.getByRole('option', { name: 'Europe/Vienna' }))
}

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
  restoreApi()
})

describe('TimeZoneSection default value', () => {
  it('shows the effective zone and its default source', () => {
    renderTimeZone()

    const input = screen.getByLabelText('Strefa czasowa')
    expect((input as HTMLInputElement).value).toBe('Europe/Warsaw')
    expect(screen.getByText('Domyślnie: Europe/Warsaw')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Przywróć domyślne' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Zapisz zmiany' }).hasAttribute('disabled')).toBe(
      true,
    )
  })
})

describe('TimeZoneSection own value', () => {
  it('shows the default value and offers the reset action for a personal choice', () => {
    const { onReset } = renderTimeZone({ source: 'PERSON' })

    expect(screen.getByText('Domyślnie: Europe/Warsaw')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Przywróć domyślne' }))
    expect(onReset).toHaveBeenCalledTimes(1)
  })
})

describe('TimeZoneSection draft save', () => {
  it('keeps the picked zone as a draft until the save button is pressed', () => {
    const { onSave } = renderTimeZone()
    const input = screen.getByLabelText<HTMLInputElement>('Strefa czasowa')

    pickVienna()

    const save = screen.getByRole('button', { name: 'Zapisz zmiany' })
    expect(onSave).not.toHaveBeenCalled()
    expect(input.value).toBe('Europe/Vienna')
    expect(save.hasAttribute('disabled')).toBe(false)

    fireEvent.click(save)
    expect(onSave).toHaveBeenCalledWith('Europe/Vienna')
  })
})

describe('TimeZoneSection draft cancel', () => {
  it('restores the confirmed value when the draft is cancelled', () => {
    const { onSave } = renderTimeZone()
    const input = screen.getByLabelText<HTMLInputElement>('Strefa czasowa')

    pickVienna()
    fireEvent.click(screen.getByRole('button', { name: 'Anuluj' }))

    expect(input.value).toBe('Europe/Warsaw')
    expect(screen.getByRole('button', { name: 'Zapisz zmiany' }).hasAttribute('disabled')).toBe(
      true,
    )
    expect(onSave).not.toHaveBeenCalled()
  })

  it('does not save a typed zone outside the supported list', () => {
    const { onSave } = renderTimeZone()
    const input = screen.getByLabelText<HTMLInputElement>('Strefa czasowa')

    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'Europe/Warsa' } })

    expect(screen.getByRole('button', { name: 'Zapisz zmiany' }).hasAttribute('disabled')).toBe(
      true,
    )
    expect(onSave).not.toHaveBeenCalled()
  })
})

describe('TimeZoneSection validation error', () => {
  it('shows the server error next to the field', () => {
    renderTimeZone({ error: 'Nieznana strefa czasowa. Wybierz z listy.' })

    expect(screen.getByText('Nieznana strefa czasowa. Wybierz z listy.')).toBeTruthy()
    expect(screen.getByLabelText('Strefa czasowa').getAttribute('aria-invalid')).toBe('true')
  })
})

describe('TimeZoneSection save failure', () => {
  it('restores the confirmed zone and shows the save error after a failed save', async () => {
    renderProfileWithZoneReply({ status: 500 })
    const input = await screen.findByLabelText<HTMLInputElement>('Strefa czasowa')

    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'Vienna' } })
    fireEvent.click(screen.getByRole('option', { name: 'Europe/Vienna' }))
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }))

    expect(await screen.findByText('Nie udało się zapisać zmian. Spróbuj ponownie.')).toBeTruthy()
    const restored = screen.getByLabelText<HTMLInputElement>('Strefa czasowa')
    expect(restored.value).toBe('Europe/Warsaw')
  })

  it('keeps the rejected draft and shows the field validation message', async () => {
    renderProfileWithZoneReply({
      status: 400,
      data: {
        status: 400,
        code: 'VALIDATION_FAILED',
        params: {},
        errors: [{ pointer: '/zone', code: 'INVALID_TIME_ZONE' }],
      },
    })
    const input = await screen.findByLabelText<HTMLInputElement>('Strefa czasowa')

    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'Vienna' } })
    fireEvent.click(screen.getByRole('option', { name: 'Europe/Vienna' }))
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }))

    expect(await screen.findByText('Nieznana strefa czasowa. Wybierz z listy.')).toBeTruthy()
    expect(screen.getByLabelText<HTMLInputElement>('Strefa czasowa').value).toBe('Europe/Vienna')
    expect(screen.queryByText('Nie udało się zapisać zmian. Spróbuj ponownie.')).toBeNull()
  })
})
