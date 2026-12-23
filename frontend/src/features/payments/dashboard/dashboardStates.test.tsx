import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import { month, openPayments } from '../../../test/paymentDashboardApi'
import { PAID, RENT } from '../../../test/paymentDashboardFixtures'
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
})

describe('the failure and the closed month', () => {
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
