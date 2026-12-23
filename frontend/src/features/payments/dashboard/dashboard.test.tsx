import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import {
  callsTo,
  DASHBOARD_PATH,
  month,
  NO_DATA,
  openPayments,
  row,
  total,
  UNKNOWN,
} from '../../../test/paymentDashboardApi'
import { fakeToday } from '../../../test/paymentServicesScreen'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../../test/viewport'

const OVERDUE = row({
  id: 'occ-late',
  title: 'Ubezpieczenie',
  bucket: 'OVERDUE',
  overdue: true,
  amount: 320,
  dueDate: '2026-12-15',
  dueInDays: -8,
  carried: true,
  month: '2026-11',
})
const RENT = row({ id: 'occ-rent', title: 'Czynsz' })
const POWER = row({
  id: 'occ-power',
  title: 'Prąd',
  amount: 186.4,
  tags: [{ id: 't', name: 'Dom' }],
})
const GAS = row({
  id: 'occ-gas',
  title: 'Gaz',
  bucket: 'AWAITING_INVOICE',
  status: 'AWAITING_INVOICE',
  amount: null,
  dueDate: null,
  dueInDays: null,
  payNow: false,
})
const ONE_OFF = row({
  id: 'occ-oneoff',
  title: 'Naprawa',
  bucket: 'AWAITING_INVOICE',
  origin: 'ONE_OFF',
  amount: null,
  currency: null,
  dueDate: null,
  dueInDays: null,
  month: null,
  undated: true,
  payNow: false,
})
const PAID = row({
  id: 'occ-paid',
  title: 'Spotify',
  bucket: 'SETTLED',
  status: 'PAID_MANUAL',
  amount: 6.99,
  currency: 'EUR',
  dueDate: '2026-12-02',
  dueInDays: -21,
  payNow: false,
})

const FULL = month({
  rows: [OVERDUE, RENT, POWER, GAS, ONE_OFF, PAID],
  owed: {
    awaitingCount: 2,
    overdueCount: 1,
    queueCount: 3,
    currencies: [
      {
        currency: 'PLN',
        toPay: total(2956.4),
        awaitingInvoice: total(0, {
          hasData: true,
          knownCount: 0,
          unknownCount: 1,
          incomplete: true,
        }),
      },
    ],
  },
  progress: { settled: 1, total: 6 },
  averageMonthlyCost: [{ currency: 'PLN', amount: 3711 }],
  history: [
    { month: '2026-11', currencies: [{ currency: 'PLN', settled: total(0) }] },
    { month: '2026-10', currencies: [{ currency: 'PLN', settled: UNKNOWN }] },
    { month: '2026-09', currencies: [] },
  ],
})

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

describe('the settle button', () => {
  it('shows the queue count and carries the filters', async () => {
    const { router } = await openPayments(
      '/payments?month=2027-01&methods=%5B%22cash%22%5D',
      { month: FULL },
      'Czynsz',
    )
    const button = screen.getByRole('button', { name: 'Sesja rozliczania (3)' })
    fireEvent.click(button)
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/payments/settle')
    })
    expect(router.state.location.search).toMatchObject({ month: '2027-01', methods: ['cash'] })
  })

  it('is absent when nothing is queued', async () => {
    await openPayments('/payments', { month: month({ rows: [RENT] }) }, 'Czynsz')
    expect(screen.queryByRole('button', { name: /Sesja rozliczania/ })).toBeNull()
  })
})

describe('the address', () => {
  it('sends the month and the filters from the address', async () => {
    const { requests } = await openPayments(
      '/payments?month=2027-01&tags=%5B%22a%22%2C%22b%22%5D&methods=%5B%22cash%22%5D&settle=%5B%22AUTO%22%5D&scope=all',
      { month: month({ month: '2027-01', rows: [RENT] }) },
      'Czynsz',
    )
    expect(callsTo(requests, DASHBOARD_PATH)[0]).toEqual({
      month: '2027-01',
      tagId: ['a', 'b'],
      methodId: 'cash',
      settleMode: 'AUTO',
    })
  })

  it('keeps the month and the scope in the address while moving', async () => {
    const { router } = await openPayments('/payments?scope=all', { month: FULL }, 'Czynsz')
    fireEvent.click(screen.getByRole('button', { name: 'Następny miesiąc' }))
    await waitFor(() => {
      expect(router.state.location.search).toEqual({ month: '2027-01', scope: 'all' })
    })
    fireEvent.click(screen.getByRole('button', { name: 'Bieżący miesiąc' }))
    await waitFor(() => {
      expect(router.state.location.search).toEqual({ scope: 'all' })
    })
  })

  it('changes the scope in the address', async () => {
    const { router } = await openPayments('/payments', { month: FULL }, 'Czynsz')
    fireEvent.click(screen.getByLabelText('Wszystkie'))
    await waitFor(() => {
      expect(router.state.location.search).toEqual({ scope: 'all' })
    })
    expect(await screen.findByText('Spotify')).toBeTruthy()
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

describe('the states', () => {
  it('invites to the first payment when there is nothing at all', async () => {
    await openPayments('/payments', { month: month() }, 'Nie masz jeszcze płatności')
    expect(screen.getByRole('button', { name: 'Dodaj usługę' })).toBeTruthy()
  })

  it('says an empty month is empty', async () => {
    const quiet = month({ averageMonthlyCost: [{ currency: 'PLN', amount: 10 }] })
    await openPayments('/payments?month=2026-03', { month: quiet }, 'Brak płatności w tym miesiącu')
  })

  it('offers to clear filters that match nothing', async () => {
    const { router } = await openPayments(
      '/payments?methods=%5B%22cash%22%5D',
      { month: month() },
      'Nic nie pasuje do filtrów',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Wyczyść filtry' }))
    await waitFor(() => {
      expect(router.state.location.search).toEqual({})
    })
  })

  it('shows a failure and loads again on retry', async () => {
    let calls = 0
    await openPayments(
      '/payments',
      {
        month: () => {
          calls += 1
          return calls === 1 ? { status: 500 } : { status: 200, data: month({ rows: [RENT] }) }
        },
      },
      'Nie udało się wczytać płatności',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }))
    expect(await screen.findByRole('button', { name: 'Czynsz' })).toBeTruthy()
  })

  it('says everything is done when only closed payments are left', async () => {
    await openPayments('/payments', { month: month({ rows: [PAID] }) }, 'Nic do obsługi')
    fireEvent.click(screen.getByRole('button', { name: 'Pokaż wszystkie' }))
    expect(await screen.findByText('Spotify')).toBeTruthy()
  })
})

describe('opening a payment', () => {
  it('opens the details beside the table and closing keeps the month and the filters', async () => {
    const { router } = await openPayments(
      '/payments?month=2027-01&scope=all',
      { month: FULL },
      'Czynsz',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Czynsz' }))
    await waitFor(() => {
      expect(router.state.location.search).toMatchObject({ month: '2027-01', open: 'occ-rent' })
    })
    expect(router.state.location.pathname).toBe('/payments')
    fireEvent.click(await screen.findByRole('button', { name: 'Zamknij szczegóły' }))
    await waitFor(() => {
      expect(router.state.location.search).toEqual({ month: '2027-01', scope: 'all' })
    })
  })

  it('opens "Uzupełnij" on the correction form', async () => {
    const { router } = await openPayments('/payments', { month: FULL }, 'Czynsz')
    fireEvent.click(screen.getByRole('button', { name: 'Uzupełnij: Gaz' }))
    await waitFor(() => {
      expect(router.state.location.search).toMatchObject({ open: 'occ-gas' })
    })
  })

  it('goes to its own screen on a phone and back to the same month', async () => {
    viewport(PHONE_WIDTH)
    const { router } = await openPayments(
      '/payments?month=2027-01&scope=all',
      { month: FULL },
      'Czynsz',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Czynsz' }))
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/payments/occurrences/occ-rent')
    })
    expect(router.state.location.search).toEqual({ month: '2027-01', scope: 'all' })
    fireEvent.click(
      within(await screen.findByRole('main')).getByRole('link', { name: 'Płatności' }),
    )
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/payments')
    })
    expect(router.state.location.search).toEqual({ month: '2027-01', scope: 'all' })
  })
})

describe('English', () => {
  it('speaks English', async () => {
    await openPayments('/payments', { month: FULL, language: 'EN' }, 'Czynsz')
    await screen.findByText('To pay now')
    expect(screen.getByText('To pay now')).toBeTruthy()
    expect(screen.getByText('Settled 1 of 6')).toBeTruthy()
    expect(screen.getByText('Waiting for an invoice · 2 payments')).toBeTruthy()
  })
})
