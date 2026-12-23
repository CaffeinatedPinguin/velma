import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import { callsTo, DASHBOARD_PATH, month, openPayments } from '../../../test/paymentDashboardApi'
import { FULL, RENT } from '../../../test/paymentDashboardFixtures'
import { fakeToday } from '../../../test/paymentServicesScreen'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../../test/viewport'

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
})

describe('opening a payment on a phone', () => {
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
