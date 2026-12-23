import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import { errorReply } from '../../../test/paymentMethodsApi'
import { NOW } from '../../../test/paymentMethodsScreen'
import { occurrencePath } from '../../../test/paymentOccurrencesApi'
import type { SettleItem } from '../../../test/paymentSettleApi'
import { openSession } from '../../../test/paymentSettleApi'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../../test/viewport'

const RENT: SettleItem = { id: 'rent', title: 'Czynsz', amount: 2450 }
const POWER: SettleItem = { id: 'power', title: 'Prąd', amount: 186.4 }
const GAS: SettleItem = { id: 'gas', title: 'Gaz', amount: null }
const DOMAIN: SettleItem = { id: 'domain', title: 'Domena', amount: 12, currency: 'EUR' }
const SETTLE_RENT = `POST ${occurrencePath('rent')}/settle`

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

function step(title: string): HTMLElement {
  return screen.getByRole('region', { name: title })
}

function amountOf(title: string): HTMLInputElement {
  return within(step(title)).getByLabelText<HTMLInputElement>('Kwota')
}

async function conflict(): ReturnType<typeof openSession> {
  const opened = await openSession({
    items: [RENT, POWER, DOMAIN],
    overrides: { [SETTLE_RENT]: errorReply(409, 'occurrence_already_settled') },
  })

  opened.server.change('rent', {
    status: 'PAID_MANUAL',
    bucket: 'SETTLED',
    paidAt: '2026-12-22T10:00:00Z',
    settledMethod: { id: 'm', name: 'Przelew', type: 'BANK_ACCOUNT', retired: false },
  })
  fireEvent.click(within(step('Czynsz')).getByRole('button', { name: 'Zapłacone' }))

  return opened
}

describe('a payment settled somewhere else', () => {
  it('shows its real state once and leaves the queue without sending again', async () => {
    const { requests } = await conflict()

    expect(await screen.findByText('Ta płatność jest już rozliczona')).toBeTruthy()
    expect(screen.getByText(/Zapłacono 2\s450,00\szł, 22 gru 2026, Przelew/)).toBeTruthy()
    expect(screen.getByText(/zostało 2/)).toBeTruthy()
    expect(requests.filter((request) => request.url.endsWith('/rent/settle'))).toHaveLength(1)
  })
})

describe('after a payment settled somewhere else', () => {
  it('moves on to the next step exactly once and keeps the counter right', async () => {
    await conflict()
    fireEvent.click(await screen.findByRole('button', { name: 'Dalej: Prąd' }))
    expect(await screen.findByRole('region', { name: 'Prąd' })).toBeTruthy()
    expect(screen.getByText('2 z 3 · rozliczone 0')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Czynsz' })).toBeNull()
    expect(screen.queryByText('Ta płatność jest już rozliczona')).toBeNull()
  })

  it('offers a reload when the state cannot be loaded after the conflict', async () => {
    const opened = await openSession({
      items: [RENT, POWER],
      overrides: { [SETTLE_RENT]: errorReply(409, 'occurrence_already_settled') },
    })

    opened.server.change('rent', { status: 'PAID_MANUAL', bucket: 'SETTLED' })
    opened.server.failLoads('rent', true)
    fireEvent.click(within(step('Czynsz')).getByRole('button', { name: 'Zapłacone' }))
    expect(await screen.findByText('Płatność zmieniła się w innym miejscu')).toBeTruthy()
    opened.server.failLoads('rent', false)
    fireEvent.click(screen.getByRole('button', { name: 'Wczytaj ponownie' }))
    expect(await screen.findByText('Ta płatność jest już rozliczona')).toBeTruthy()
  })
})

describe('a failed save', () => {
  it('keeps the step and what was typed', async () => {
    await openSession({
      items: [RENT, POWER],
      overrides: { [SETTLE_RENT]: { status: 500 } },
    })
    fireEvent.change(amountOf('Czynsz'), { target: { value: '99' } })
    fireEvent.click(within(step('Czynsz')).getByRole('button', { name: 'Zapłacone' }))
    expect(await screen.findByText('Nie udało się zapisać')).toBeTruthy()
    expect(amountOf('Czynsz').value).toBe('99')
    expect(screen.getByText('Wpisane dane zostały. Spróbuj ponownie.')).toBeTruthy()
  })
})

describe('an unknown amount', () => {
  it('disables "Zapłacone" with the message, and keeps the other actions', async () => {
    await openSession({ items: [GAS, POWER] })
    const panel = step('Gaz')

    expect(
      within(panel).getByText('Podaj kwotę, żeby oznaczyć jako zapłacone. Zero jest dozwolone.'),
    ).toBeTruthy()
    expect(within(panel).getByRole('button', { name: 'Zapłacone' }).hasAttribute('disabled')).toBe(
      true,
    )
    expect(within(panel).getByRole('button', { name: 'Pomiń' }).hasAttribute('disabled')).toBe(
      false,
    )
    fireEvent.change(amountOf('Gaz'), { target: { value: '0' } })
    expect(within(panel).getByRole('button', { name: 'Zapłacone' }).hasAttribute('disabled')).toBe(
      false,
    )
  })
})

describe('leaving a changed step', () => {
  it('asks once and keeps the step when the person stays', async () => {
    await openSession({ items: [RENT, POWER] })
    fireEvent.change(amountOf('Czynsz'), { target: { value: '1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Następna płatność' }))
    expect(await screen.findByText('Odrzucić zmiany?')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Anuluj' }))
    expect(amountOf('Czynsz').value).toBe('1')
  })

  it('drops the typed data when the person agrees', async () => {
    await openSession({ items: [RENT, POWER] })
    fireEvent.change(amountOf('Czynsz'), { target: { value: '1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Przejdź do: Prąd' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Odrzuć' }))
    expect(await screen.findByRole('region', { name: 'Prąd' })).toBeTruthy()
  })

  it('does not ask for an untouched step', async () => {
    await openSession({ items: [RENT, POWER] })
    fireEvent.click(screen.getByRole('button', { name: 'Następna płatność' }))
    expect(await screen.findByRole('region', { name: 'Prąd' })).toBeTruthy()
    expect(screen.queryByText('Odrzucić zmiany?')).toBeNull()
  })
})

describe('the end of the session', () => {
  it('sums up what was settled, skipped and postponed per currency', async () => {
    await openSession({ items: [RENT, DOMAIN, POWER] })
    fireEvent.click(within(step('Czynsz')).getByRole('button', { name: 'Zapłacone' }))
    await screen.findByRole('region', { name: 'Domena' })
    fireEvent.click(within(step('Domena')).getByRole('button', { name: 'Pomiń' }))
    await screen.findByRole('region', { name: 'Prąd' })
    fireEvent.click(within(step('Prąd')).getByRole('button', { name: 'Zapłacone' }))
    expect(await screen.findByText('Sesja zakończona')).toBeTruthy()
    expect(screen.getByText(/Zapłacone: 2 · pominięte: 1 · z przypomnieniem: 0/)).toBeTruthy()
    expect(screen.getByText(/2\s636,40\szł/)).toBeTruthy()
    expect(screen.getByText(/12,00\s€/)).toBeTruthy()
  })

  it('brings a postponed payment back before the end', async () => {
    await openSession({ items: [RENT, POWER] })
    fireEvent.click(within(step('Czynsz')).getByRole('button', { name: 'Odłóż w sesji' }))
    fireEvent.click(
      within(await screen.findByRole('region', { name: 'Prąd' })).getByRole('button', {
        name: 'Zapłacone',
      }),
    )
    expect(await screen.findByRole('region', { name: 'Czynsz' })).toBeTruthy()
    expect(screen.queryByText('Sesja zakończona')).toBeNull()
  })

  it('says there is nothing to settle for an empty queue', async () => {
    await openSession({ items: [] })
    expect(await screen.findByText('Nie ma nic do rozliczenia')).toBeTruthy()
  })
})

describe('the phone and English', () => {
  it('opens the queue sheet with the counter', async () => {
    viewport(PHONE_WIDTH)
    await openSession({ items: [RENT, POWER] })
    expect(screen.queryByRole('region', { name: 'Kolejka' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Kolejka: 1 z 2' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Przejdź do: Prąd' }))
    expect(await screen.findByRole('region', { name: 'Prąd' })).toBeTruthy()
  })

  it('speaks English', async () => {
    await i18n.changeLanguage(Language.EN)
    await openSession({ items: [RENT, POWER], language: 'EN' }, '/payments/settle', 'Czynsz')
    expect(screen.getByText('1 of 2 · settled 0')).toBeTruthy()
    expect(within(step('Czynsz')).getByRole('button', { name: 'Postpone in session' })).toBeTruthy()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'End session' })).toBeTruthy()
    })
  })
})
