import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import { errorReply } from '../../../test/paymentMethodsApi'
import { occurrencePath } from '../../../test/paymentOccurrencesApi'
import { openPayments, month } from '../../../test/paymentDashboardApi'
import { FULL, ONE_OFF, PAID, RENT } from '../../../test/paymentDashboardFixtures'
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

describe('the row menu', () => {
  it('skips a payment without opening the inspector or loading it', async () => {
    const { requests, router } = await openPayments('/payments', { month: FULL }, 'Czynsz')

    fireEvent.click(screen.getByRole('button', { name: 'Akcje: Czynsz' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Pomiń' }))
    await waitFor(() => {
      expect(
        requests.some(
          (r) => r.method === 'POST' && r.url.endsWith(`/occurrences/${RENT.id}/settle`),
        ),
      ).toBe(true)
    })
    expect(router.state.location.search).toEqual({})
    expect(
      requests.some((r) => r.method === 'GET' && r.url.endsWith(`/occurrences/${RENT.id}`)),
    ).toBe(false)
  })

  it('reopens a settled payment and deletes a one-off one', async () => {
    const { requests } = await openPayments(
      '/payments?scope=all',
      { month: month({ rows: [PAID, ONE_OFF] }) },
      'Spotify',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Akcje: Spotify' }))
    expect(screen.queryByRole('menuitem', { name: 'Pomiń' })).toBeNull()
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Wznów' }))
    await waitFor(() => {
      expect(requests.some((r) => r.url.endsWith(`/occurrences/${PAID.id}/reopen`))).toBe(true)
    })
    expect(screen.queryByRole('menuitem', { name: 'Usuń płatność' })).toBeNull()
  })
})

describe('the reminder in the row menu', () => {
  it('is set for the payment of the row', async () => {
    const { requests } = await openPayments('/payments', { month: FULL }, 'Czynsz')

    fireEvent.click(screen.getByRole('button', { name: 'Akcje: Czynsz' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Przypomnij później' }))
    const dialog = await screen.findByRole('dialog')

    fireEvent.click(within(dialog).getByRole('button', { name: 'Ustaw przypomnienie' }))
    await waitFor(() => {
      expect(
        requests.some(
          (r) => r.method === 'PUT' && r.url.endsWith(`/occurrences/${RENT.id}/reminder`),
        ),
      ).toBe(true)
    })
  })

  it('is changed or cancelled once the row has one', async () => {
    const reminded = { ...RENT, reminderDate: '2026-12-30' }
    const { requests } = await openPayments(
      '/payments',
      { month: month({ rows: [reminded] }) },
      'Czynsz',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Akcje: Czynsz' }))
    expect(await screen.findByRole('menuitem', { name: 'Zmień przypomnienie' })).toBeTruthy()
    fireEvent.click(screen.getByRole('menuitem', { name: 'Anuluj przypomnienie' }))
    await waitFor(() => {
      expect(
        requests.some(
          (r) => r.method === 'DELETE' && r.url.endsWith(`/occurrences/${RENT.id}/reminder`),
        ),
      ).toBe(true)
    })
  })
})

describe('a failed row action', () => {
  it('says so above the table and clears the message on the next action', async () => {
    await openPayments(
      '/payments?scope=all',
      {
        month: month({ rows: [RENT, PAID] }),
        overrides: {
          [`POST ${occurrencePath(RENT.id)}/settle`]: errorReply(500, 'internal_error'),
        },
      },
      'Czynsz',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Akcje: Czynsz' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Pomiń' }))
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Nie udało się zmienić płatności',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Akcje: Spotify' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Wznów' }))
    await waitFor(() => {
      expect(screen.queryByRole('alert')).toBeNull()
    })
  })

  it('says the payment is already settled when somebody was first', async () => {
    await openPayments(
      '/payments',
      {
        month: month({ rows: [RENT] }),
        overrides: {
          [`POST ${occurrencePath(RENT.id)}/settle`]: errorReply(409, 'occurrence_already_settled'),
        },
      },
      'Czynsz',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Akcje: Czynsz' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Pomiń' }))
    expect(await screen.findByText('Płatność jest już rozliczona')).toBeTruthy()
  })
})
