import { cleanup, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import { month, NO_DATA, openPayments, total } from '../../../test/paymentDashboardApi'
import { FULL } from '../../../test/paymentDashboardFixtures'
import { fakeToday } from '../../../test/paymentServicesScreen'
import { DESKTOP_WIDTH, viewport } from '../../../test/viewport'

beforeEach(async () => {
  fakeToday()
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
  vi.useRealTimers()
})

describe('the month table', () => {
  it('groups the rows and shows the sums of a group per currency', async () => {
    await openPayments('/payments?scope=all', { month: FULL }, 'Czynsz')
    expect(screen.getByText('Po terminie · 1 płatn.')).toBeTruthy()
    expect(screen.getByText('28 gru · za 5 dni · 2 płatn.')).toBeTruthy()
    expect(screen.getByText('2 636,40 zł')).toBeTruthy()
    expect(screen.getByText('Oczekuje faktury · 2 płatn.')).toBeTruthy()
    expect(screen.getByText('Rozliczone · 1 płatn.')).toBeTruthy()
    const late = screen.getByRole('button', { name: 'Ubezpieczenie' }).closest('li')

    expect(late).not.toBeNull()
    expect(within(late as HTMLElement).getAllByText('8 dni po terminie').length).toBeGreaterThan(0)
    expect(
      within(late as HTMLElement).getAllByText('z miesiąca Listopad 2026').length,
    ).toBeGreaterThan(0)
  })

  it('lists the carried row once and keeps the dateless one-off in the invoice group', async () => {
    await openPayments('/payments', { month: FULL }, 'Czynsz')
    expect(screen.getAllByRole('button', { name: 'Ubezpieczenie' })).toHaveLength(1)
    const oneOff = screen.getByRole('button', { name: 'Naprawa' }).closest('li') as HTMLElement

    expect(within(oneOff).getAllByText('bez terminu').length).toBeGreaterThan(0)
    expect(within(oneOff).getByRole('button', { name: 'Uzupełnij: Naprawa' })).toBeTruthy()
    // "Do obsługi" hides the settled group.
    expect(screen.queryByText('Spotify')).toBeNull()
  })

  it('shows an unknown amount as such, never as zero', async () => {
    await openPayments('/payments', { month: FULL }, 'Czynsz')
    const gas = screen.getByRole('button', { name: 'Gaz' }).closest('li') as HTMLElement

    expect(within(gas).getByText('kwota nieznana')).toBeTruthy()
    expect(within(gas).queryByText(/0,00/)).toBeNull()
    expect(screen.getByText('Oczekuje faktury · 2 płatn.')).toBeTruthy()
    expect(screen.getAllByText('bez kwoty').length).toBeGreaterThan(0)
  })
})

describe('the summary strip and the history', () => {
  it('shows what is owed now, the progress and the average', async () => {
    await openPayments('/payments', { month: FULL }, 'Czynsz')
    expect(screen.getByText('Do zapłaty teraz')).toBeTruthy()
    expect(screen.getByText('2 956,40 zł')).toBeTruthy()
    expect(screen.getByText('1 zaległa')).toBeTruthy()
    expect(screen.getByText('Rozliczone 1 z 6')).toBeTruthy()
    expect(screen.getByText('3 711,00 zł')).toBeTruthy()
    expect(screen.getByText('5 do obsługi')).toBeTruthy()
  })

  it('tells zero, unknown and no data apart in the earlier months', async () => {
    await openPayments('/payments', { month: FULL }, 'Czynsz')
    const history = screen.getByRole('region', { name: 'Rozliczone wcześniej' })

    expect(within(history).getByText('0,00 zł')).toBeTruthy()
    expect(within(history).getByText('kwota nieznana')).toBeTruthy()
    expect(within(history).getByText('brak danych')).toBeTruthy()
    const link = within(history).getByRole('link', { name: 'Wszystkie statystyki →' })

    expect(link.getAttribute('href')).toBe('/payments/statistics')
  })

  it('marks an incomplete sum', async () => {
    const incomplete = month({
      ...FULL,
      owed: {
        ...FULL.owed,
        currencies: [
          {
            currency: 'PLN',
            toPay: total(100, { incomplete: true, unknownCount: 1 }),
            awaitingInvoice: NO_DATA,
          },
        ],
      },
    })

    await openPayments('/payments', { month: incomplete }, 'Czynsz')
    expect(screen.getAllByText('suma niepełna: część kwot jest nieznana').length).toBeGreaterThan(0)
  })
})

describe('the planned preview', () => {
  it('shows projections with no link and no action', async () => {
    const future = month({
      month: '2027-01',
      projections: [
        {
          period: '2027-01',
          provider: {},
          service: { id: 'svc-rent', title: 'Czynsz' },
          serviceSettleMode: 'MANUAL',
          tags: [],
          amount: 2450,
          currency: 'PLN',
          dueDate: '2027-01-10',
          dueInDays: 18,
        },
        {
          period: '2027-01',
          provider: {},
          service: { id: 'svc-gas', title: 'Gaz' },
          serviceSettleMode: 'MANUAL',
          tags: [],
          amount: null,
          currency: 'PLN',
          dueDate: null,
        },
      ],
    })

    await openPayments('/payments?month=2027-01', { month: future }, 'Czynsz')
    expect(screen.getByText(/Tylko podgląd/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Czynsz' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Czynsz' })).toBeNull()
    expect(screen.getByText('Po fakturze · 1 płatn.')).toBeTruthy()
    expect(screen.getByText('kwota nieznana')).toBeTruthy()
  })
})
