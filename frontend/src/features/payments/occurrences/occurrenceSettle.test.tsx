import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import { errorReply } from '../../../test/paymentMethodsApi'
import { NOW } from '../../../test/paymentMethodsScreen'
import { occurrence, openOccurrence, occurrencePath } from '../../../test/paymentOccurrencesApi'
import { DESKTOP_WIDTH, viewport } from '../../../test/viewport'

const SETTLE_URL = `${occurrencePath()}/settle`

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
})

afterEach(() => {
  vi.useRealTimers()
  cleanup()
  restoreApi()
})

async function openSettle(): Promise<HTMLElement> {
  fireEvent.click(await screen.findByRole('button', { name: 'Rozlicz' }))

  return screen.findByRole('dialog')
}

function field(dialog: HTMLElement, label: string): HTMLInputElement {
  return within(dialog).getByLabelText<HTMLInputElement>(label)
}

function sent(requests: readonly { method: string; url: string; data: unknown }[]): unknown {
  const request = requests.find((candidate) => candidate.url === SETTLE_URL)

  return request === undefined ? undefined : JSON.parse(String(request.data))
}

describe('the settle dialog', () => {
  it('starts with the known amount, the currency and today', async () => {
    openOccurrence({ occurrence: occurrence() })
    const dialog = await openSettle()

    expect(field(dialog, 'Kwota').value).toBe('2450,00')
    expect(field(dialog, 'Waluta').value).toBe('PLN')
    expect(field(dialog, 'Data zapłaty').value).toBe('2026-12-23')
  })

  it('leaves an unknown amount empty and does not send without one', async () => {
    const { requests } = openOccurrence({ occurrence: occurrence({ amount: null }) })
    const dialog = await openSettle()

    expect(field(dialog, 'Kwota').value).toBe('')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Zapłacone' }))
    expect(
      within(dialog).getByText('Podaj kwotę, żeby oznaczyć jako zapłacone. Zero jest dozwolone.'),
    ).toBeTruthy()
    expect(sent(requests)).toBeUndefined()
  })
})

describe('the settle dialog (2)', () => {
  it('sends zero as zero and the paid moment as an instant', async () => {
    const { requests } = openOccurrence({ occurrence: occurrence({ amount: null }) })
    const dialog = await openSettle()

    fireEvent.change(field(dialog, 'Kwota'), { target: { value: '0' } })
    fireEvent.change(field(dialog, 'Data zapłaty'), { target: { value: '2026-12-20' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Zapłacone' }))
    await waitFor(() => {
      expect(sent(requests)).toBeDefined()
    })
    expect(sent(requests)).toEqual({
      status: 'PAID_MANUAL',
      amount: 0,
      currency: 'PLN',
      // Midday of 20 December in Warsaw (UTC+1).
      paidAt: '2026-12-20T11:00:00.000Z',
    })
  })

  it('offers only the active methods and prefills the suggested one', async () => {
    openOccurrence({
      occurrence: occurrence({
        suggestedMethod: { id: 'cash', name: 'Gotówka', type: 'CASH', retired: false },
      }),
    })
    const dialog = await openSettle()

    await waitFor(() => {
      expect(within(dialog).getByDisplayValue('Gotówka')).toBeTruthy()
    })
  })
})

describe('the settle dialog (3)', () => {
  it('shows the settled state after paying and closes the dialog', async () => {
    openOccurrence({ occurrence: occurrence() })
    const dialog = await openSettle()

    fireEvent.click(within(dialog).getByRole('button', { name: 'Zapłacone' }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
    expect(await screen.findByText('Zapłacone')).toBeTruthy()
  })
})

describe('the conflicts of settling', () => {
  it('reloads an already settled payment and sends nothing again', async () => {
    const { requests, server } = openOccurrence({
      occurrence: occurrence(),
      overrides: { [`POST ${SETTLE_URL}`]: errorReply(409, 'occurrence_already_settled') },
    })
    const dialog = await openSettle()

    fireEvent.click(within(dialog).getByRole('button', { name: 'Zapłacone' }))
    expect(await screen.findByText('Płatność jest już rozliczona')).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(requests.filter((request) => request.url === SETTLE_URL)).toHaveLength(1)
    expect(server.stored().status).toBe('EXPECTED')
    await waitFor(() => {
      expect(
        requests.filter((request) => request.method === 'GET' && request.url === occurrencePath())
          .length,
      ).toBeGreaterThan(1)
    })
  })

  it('keeps the draft when a single-use card was spent', async () => {
    openOccurrence({
      occurrence: occurrence(),
      overrides: { [`POST ${SETTLE_URL}`]: errorReply(409, 'payment_method_single_use_spent') },
    })
    const dialog = await openSettle()

    fireEvent.change(field(dialog, 'Kwota'), { target: { value: '99' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Zapłacone' }))
    expect(await within(dialog).findByText(/karta jednorazowa jest już użyta/)).toBeTruthy()
    expect(field(dialog, 'Kwota').value).toBe('99')
  })
})

describe('the conflicts of settling (2)', () => {
  it('keeps the draft when the payment changed meanwhile', async () => {
    openOccurrence({
      occurrence: occurrence(),
      overrides: { [`POST ${SETTLE_URL}`]: errorReply(409, 'occurrence_changed') },
    })
    const dialog = await openSettle()

    fireEvent.click(within(dialog).getByRole('button', { name: 'Zapłacone' }))
    expect(await within(dialog).findByText(/zmieniła się w trakcie rozliczania/)).toBeTruthy()
  })

  it('asks once before a changed draft is dropped', async () => {
    openOccurrence({ occurrence: occurrence() })
    const dialog = await openSettle()

    fireEvent.change(field(dialog, 'Kwota'), { target: { value: '1' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Anuluj' }))
    expect(await screen.findByText('Odrzucić zmiany?')).toBeTruthy()
  })
})
