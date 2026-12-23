import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { apiKey, mockApi, restoreApi } from '../../../test/apiAdapter'
import type { ApiRequest } from '../../../test/apiAdapter'
import { errorReply, methodsServer, SETTINGS_PATH } from '../../../test/paymentMethodsApi'
import { renderApp } from '../../../test/renderApp'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../../test/viewport'

async function openSettings(
  options: Partial<Parameters<typeof methodsServer>[0]> = {},
): Promise<ApiRequest[]> {
  const requests = mockApi(methodsServer({ methods: [], ...options }).respond)

  renderApp('/settings')
  await screen.findByRole('heading', { name: 'Przypomnienia płatności' })
  await screen.findByRole('switch', { name: 'Zbliżający się termin' })

  return requests
}

/** The card itself: other Settings cards have their own "Zapisz zmiany" and "Anuluj". */
function card(): HTMLElement {
  const heading = screen.getByRole('heading', { name: /Przypomnienia płatności|Payment reminders/ })

  if (heading.parentElement === null) {
    throw new Error('the heading has no card')
  }

  return heading.parentElement
}

function saveButton(): HTMLButtonElement {
  return within(card()).getByRole<HTMLButtonElement>('button', { name: 'Zapisz zmiany' })
}

function days(rule: string): HTMLInputElement {
  return screen.getByLabelText<HTMLInputElement>(`Dni: ${rule}`)
}

function saved(requests: readonly ApiRequest[]): unknown {
  const request = requests.find(
    (candidate) => candidate.method === 'PUT' && candidate.url === SETTINGS_PATH,
  )

  if (request === undefined) {
    throw new Error('no settings request')
  }

  return JSON.parse(String(request.data))
}

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
})

describe('the layout of the card', () => {
  it('shows two groups with the units', async () => {
    await openSettings()
    expect(screen.getByText('Terminy płatności')).toBeTruthy()
    expect(screen.getByText('Koniec ważności')).toBeTruthy()
    expect(screen.getAllByText('dni przed')).toHaveLength(3)
    expect(screen.getAllByText('dni po')).toHaveLength(1)
  })

  it('shows the stored counts and switches', async () => {
    await openSettings()
    expect(days('Zbliżający się termin').value).toBe('3')
    expect(days('Brakująca faktura').value).toBe('7')
    const due = screen.getByRole<HTMLInputElement>('switch', { name: 'Zbliżający się termin' })

    expect(due.checked).toBe(true)
  })

  it('keeps the count of an off kind but does not let it be edited', async () => {
    await openSettings()
    expect(days('Wygaśnięcie karty').disabled).toBe(true)
    expect(days('Zbliżający się termin').disabled).toBe(false)
  })
})

describe('saving the card', () => {
  it('is disabled while nothing changed', async () => {
    await openSettings()
    expect(saveButton().disabled).toBe(true)
  })

  it('sends all four kinds at once and shows the result', async () => {
    const requests = await openSettings()

    fireEvent.click(screen.getByRole('switch', { name: 'Wygaśnięcie karty' }))
    fireEvent.change(days('Wygaśnięcie karty'), { target: { value: '0' } })
    fireEvent.change(days('Zbliżający się termin'), { target: { value: '5' } })
    fireEvent.click(saveButton())
    await waitFor(() => {
      expect(requests.some((request) => request.method === 'PUT')).toBe(true)
    })
    expect(saved(requests)).toEqual({
      dueSoon: { enabled: true, days: 5 },
      missingInvoice: { enabled: false, days: 7 },
      serviceEnd: { enabled: false, days: 14 },
      cardExpiry: { enabled: true, days: 0 },
    })
    expect(await screen.findByText('Zapisano.')).toBeTruthy()
    expect(saveButton().disabled).toBe(true)
  })
})

describe('the range of the days', () => {
  it('keeps digits only and refuses a count above 365', async () => {
    await openSettings()
    fireEvent.change(days('Zbliżający się termin'), { target: { value: '4x00' } })
    expect(days('Zbliżający się termin').value).toBe('400')
    expect(screen.getByText('Podaj liczbę od 0 do 365.')).toBeTruthy()
    expect(saveButton().disabled).toBe(true)
  })

  it('accepts 365 and sends nothing before a save', async () => {
    const requests = await openSettings()

    fireEvent.change(days('Zbliżający się termin'), { target: { value: '365' } })
    expect(screen.queryByText('Podaj liczbę od 0 do 365.')).toBeNull()
    expect(
      requests.some((request) => request.url === SETTINGS_PATH && request.method === 'PUT'),
    ).toBe(false)
  })
})

describe('cancel and failure', () => {
  it('restores the stored values on "Anuluj"', async () => {
    await openSettings()
    fireEvent.change(days('Zbliżający się termin'), { target: { value: '9' } })
    fireEvent.click(within(card()).getByRole('button', { name: 'Anuluj' }))
    expect(days('Zbliżający się termin').value).toBe('3')
  })

  it('keeps the draft and says so when saving fails', async () => {
    await openSettings({
      overrides: { [apiKey('PUT', SETTINGS_PATH)]: errorReply(500, 'internal_error') },
    })
    fireEvent.change(days('Zbliżający się termin'), { target: { value: '9' } })
    fireEvent.click(saveButton())
    expect(await screen.findByText('Nie udało się zapisać')).toBeTruthy()
    expect(screen.getByText('Zmiany zostały w formularzu.')).toBeTruthy()
    expect(days('Zbliżający się termin').value).toBe('9')
  })
})

describe('the Pushover warning', () => {
  it('shows when Pushover is not set up', async () => {
    await openSettings({ pushoverConfigured: false })
    expect(
      await screen.findByText(/Powiadomienia nie dotrą, dopóki nie ustawisz Pushovera/),
    ).toBeTruthy()
  })

  it('is absent when Pushover is set up', async () => {
    await openSettings({ pushoverConfigured: true })
    expect(screen.queryByText(/Powiadomienia nie dotrą/)).toBeNull()
  })
})

describe('loading and language', () => {
  it('shows a load error with a retry', async () => {
    let fail = true
    const server = methodsServer({ methods: [] })

    mockApi((request) =>
      fail && request.url === SETTINGS_PATH
        ? errorReply(500, 'internal_error')
        : server.respond(request),
    )
    renderApp('/settings')
    expect(await screen.findByText('Nie udało się wczytać przypomnień')).toBeTruthy()
    fail = false
    fireEvent.click(
      within(screen.getByRole('alert')).getByRole('button', { name: 'Spróbuj ponownie' }),
    )
    expect(await screen.findByRole('switch', { name: 'Zbliżający się termin' })).toBeTruthy()
  })

  it('works on a phone and in English', async () => {
    viewport(PHONE_WIDTH)
    mockApi(methodsServer({ methods: [], language: 'EN' }).respond)
    renderApp('/settings')
    expect(await screen.findByRole('heading', { name: 'Payment reminders' })).toBeTruthy()
    expect(await screen.findByRole('switch', { name: 'Upcoming due date' })).toBeTruthy()
    expect(screen.getAllByText('days before')).toHaveLength(3)
    expect(within(card()).getByRole('button', { name: 'Save changes' })).toBeTruthy()
  })
})
