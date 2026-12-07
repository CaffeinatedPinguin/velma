import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../../app/i18n'
import { ErrorCode } from '../../shared/api/generated/enums'
import { Language } from '../../shared/i18n/language'
import { TOUCH_TARGET_REM } from '../../shared/ui'
import { restoreApi } from '../../test/apiAdapter'
import {
  PUSHOVER_PATH,
  SAVED_TOKEN,
  TEST_PATH,
  actionRow,
  expectEmptyFields,
  expectKeysNotStored,
  expectNoticeBelowButtons,
  expectSavedRequest,
  fillKeys,
  hasRequest,
  readyState,
  renderSettings,
} from '../../test/notificationSettings'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../test/viewport'

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
  restoreApi()
  localStorage.clear()
  viewport(DESKTOP_WIDTH)
})

describe('Pushover settings block', () => {
  it('shows the method as not set and hides the configured-only actions', async () => {
    await renderSettings(readyState())

    expect(screen.getByText('Brak')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Zapisz' })).toHaveProperty('disabled', true)
    expect(screen.queryByRole('button', { name: 'Wyślij testowe' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Usuń' })).toBeNull()
    expectEmptyFields()

    const token = screen.getByLabelText<HTMLInputElement>('Token aplikacji')
    const userKey = screen.getByLabelText<HTMLInputElement>('Klucz użytkownika')
    expect(token.autocomplete).toBe('off')
    expect(userKey.autocomplete).toBe('off')
  })

  it('saves the exact keys, clears the fields and keeps them out of every store', async () => {
    const { requests, queryClient } = await renderSettings(readyState())
    fillKeys()

    fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }))

    await waitFor(() => {
      expectSavedRequest(requests)
    })
    expect(hasRequest(requests, 'GET', `${PUSHOVER_PATH}?${SAVED_TOKEN}`)).toBe(false)
    expect(await screen.findByText('Skonfigurowane')).toBeTruthy()
    expectNoticeBelowButtons('Zapisz', 'Zapisano klucze Pushover.')
    expectEmptyFields()
    expectKeysNotStored(queryClient)
  })
})

describe('Pushover action row', () => {
  it('puts save, test and delete in one right-aligned row', async () => {
    await renderSettings(readyState({ configured: true }))

    const row = actionRow('Zapisz')
    expect(screen.getByRole('button', { name: 'Wyślij testowe' }).parentElement).toBe(row)
    expect(screen.getByRole('button', { name: 'Usuń' }).parentElement).toBe(row)
    expect(row.style.getPropertyValue('--group-justify')).toBe('flex-end')
  })
})

describe('Pushover test message', () => {
  it('sends a test message on the stored keys', async () => {
    const { requests } = await renderSettings(readyState({ configured: true }))

    fireEvent.click(screen.getByRole('button', { name: 'Wyślij testowe' }))

    await waitFor(() => {
      expect(hasRequest(requests, 'POST', TEST_PATH)).toBe(true)
    })
    expect(await screen.findByText('Wysłano wiadomość testową.')).toBeTruthy()
    expectNoticeBelowButtons('Wyślij testowe', 'Wysłano wiadomość testową.')
  })

  it('shows the translated sentence when the test message fails', async () => {
    const state = readyState({
      configured: true,
      testReply: { status: 502, data: { code: ErrorCode.PUSHOVER_TEST_FAILED } },
    })
    await renderSettings(state)

    fireEvent.click(screen.getByRole('button', { name: 'Wyślij testowe' }))

    expect(
      await screen.findByText(
        'Nie udało się wysłać wiadomości testowej. Sprawdź klucze i spróbuj ponownie.',
      ),
    ).toBeTruthy()
  })
})

describe('Pushover keys removal', () => {
  it('removes the keys only after the confirmation', async () => {
    const { requests } = await renderSettings(readyState({ configured: true }))

    fireEvent.click(screen.getByRole('button', { name: 'Usuń' }))

    expect(await screen.findByRole('dialog')).toBeTruthy()
    expect(hasRequest(requests, 'DELETE', PUSHOVER_PATH)).toBe(false)

    fireEvent.click(screen.getByRole('button', { name: 'Usuń klucze' }))

    await waitFor(() => {
      expect(hasRequest(requests, 'DELETE', PUSHOVER_PATH)).toBe(true)
    })
    expect(await screen.findByText('Brak')).toBeTruthy()
  })

  it('blocks saving and explains when the server has no encryption key', async () => {
    await renderSettings(readyState({ available: false }))

    expect(
      screen.getByText('Serwer nie ma skonfigurowanego szyfrowania kluczy powiadomień.'),
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Zapisz' })).toHaveProperty('disabled', true)
    expect(screen.getByLabelText('Token aplikacji')).toHaveProperty('disabled', true)
  })

  it('disables the test message but keeps removal when the server has no encryption key', async () => {
    await renderSettings(readyState({ available: false, configured: true }))

    expect(screen.getByRole('button', { name: 'Wyślij testowe' })).toHaveProperty('disabled', true)
    expect(screen.getByRole('button', { name: 'Usuń' })).toHaveProperty('disabled', false)
  })
})

describe('Pushover settings block on the phone', () => {
  it('keeps every action reachable with a 44 px touch target', async () => {
    viewport(PHONE_WIDTH)
    await renderSettings(readyState({ configured: true }))

    for (const name of ['Zapisz', 'Wyślij testowe', 'Usuń']) {
      expect(screen.getByRole('button', { name }).style.minHeight).toBe(TOUCH_TARGET_REM)
    }
    for (const name of ['Token aplikacji', 'Klucz użytkownika']) {
      const field = screen.getByLabelText(name).parentElement
      if (field === null) {
        throw new Error('the key field has no wrapper')
      }
      expect(field.style.minHeight).toBe(TOUCH_TARGET_REM)
    }

    fireEvent.click(screen.getByRole('button', { name: 'Usuń' }))
    expect(await screen.findByRole('dialog')).toBeTruthy()
  })
})

describe('Pushover key visibility toggle', () => {
  it('gives every eye an accessible name and a tooltip in Polish', async () => {
    await renderSettings(readyState())

    const eyes = screen.getAllByRole('button', { name: 'Pokaż lub ukryj klucz' })
    expect(eyes).toHaveLength(2)
    for (const eye of eyes) {
      expect(eye.getAttribute('title')).toBe('Pokaż lub ukryj klucz')
    }
  })

  it('translates the eye for English', async () => {
    await renderSettings(readyState({ language: 'EN' }))

    expect(screen.getAllByRole('button', { name: 'Show or hide the key' })).toHaveLength(2)
  })
})

describe('Pushover settings block in English', () => {
  it('translates the section and its state', async () => {
    await renderSettings(readyState({ language: 'EN' }))

    expect(await screen.findByRole('heading', { level: 2, name: 'Notifications' })).toBeTruthy()
    expect(screen.getByText('Not set')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Save' })).toBeTruthy()
  })
})
