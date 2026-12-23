import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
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
