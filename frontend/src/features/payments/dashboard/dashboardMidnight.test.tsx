import type { QueryClient } from '@tanstack/react-query'
import { act, cleanup, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import {
  callsTo,
  DASHBOARD_PATH,
  month,
  openPayments,
  row,
} from '../../../test/paymentDashboardApi'
import { DESKTOP_WIDTH, viewport } from '../../../test/viewport'

// Warsaw is UTC+1 in December: 22:59:30 UTC on the 31st is 23:59:30 there.
const BEFORE_MIDNIGHT = '2026-12-31T22:59:30Z'
const AFTER_MIDNIGHT = '2026-12-31T23:00:30Z'

/** The clock passes midnight and the date query ticks, as its refetch interval does. */
async function passMidnight(queryClient: QueryClient): Promise<void> {
  vi.setSystemTime(new Date(AFTER_MIDNIGHT))
  await act(async () => {
    await queryClient.refetchQueries({ queryKey: ['business-date'] })
  })
}

beforeEach(async () => {
  // Only the date is faked: the query client and the waits keep real timers.
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(BEFORE_MIDNIGHT))
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
  vi.useRealTimers()
})

describe('the month view over midnight', () => {
  it('moves to the new month and asks again when the day changes', async () => {
    const answer = month({ rows: [row()] })
    const { requests, queryClient } = await openPayments('/payments', { month: answer }, 'Czynsz')

    expect(screen.getByText('Grudzień 2026')).toBeTruthy()
    expect(callsTo(requests, DASHBOARD_PATH)).toHaveLength(1)
    await passMidnight(queryClient)
    await waitFor(() => {
      expect(screen.getByText('Styczeń 2027')).toBeTruthy()
    })
    await waitFor(() => {
      expect(callsTo(requests, DASHBOARD_PATH).length).toBeGreaterThan(1)
    })
  })

  it('keeps a month chosen in the address', async () => {
    const { queryClient } = await openPayments(
      '/payments?month=2026-06',
      { month: month({ rows: [row()] }) },
      'Czynsz',
    )

    await passMidnight(queryClient)
    expect(screen.getByText('Czerwiec 2026')).toBeTruthy()
  })
})
