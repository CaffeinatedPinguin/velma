import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import type { PaymentStatisticsRowBody } from '../../../shared/api/generated/types'
import { restoreApi } from '../../../test/apiAdapter'
import {
  callsTo,
  NO_DATA,
  openPayments,
  statistics,
  STATISTICS_PATH,
  total,
  UNKNOWN,
} from '../../../test/paymentDashboardApi'
import { fakeToday } from '../../../test/paymentServicesScreen'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../../test/viewport'

function line(
  title: string | null,
  months: PaymentStatisticsRowBody['months'],
  sum: PaymentStatisticsRowBody['total'],
  ended = false,
): PaymentStatisticsRowBody {
  return {
    ended,
    months,
    total: sum,
    service: title === null ? null : { id: `svc-${title}`, title },
  }
}

const PLN = {
  currency: 'PLN',
  averagePerMonth: 700,
  grandTotal: total(4200, { incomplete: true, unknownCount: 1 }),
  monthTotals: [total(700), total(700), total(700), total(700), total(700), total(700)],
  rows: [
    line(
      'Czynsz',
      [total(600), total(600), NO_DATA, total(600), total(600), total(600)],
      total(3000),
    ),
    line('Siłownia', [NO_DATA, NO_DATA, NO_DATA, NO_DATA, NO_DATA, UNKNOWN], UNKNOWN),
    line('Gazeta', [total(30), NO_DATA, NO_DATA, NO_DATA, NO_DATA, NO_DATA], total(30), true),
    line(null, [NO_DATA, total(240), NO_DATA, NO_DATA, NO_DATA, NO_DATA], total(240)),
  ],
}
const EUR = {
  currency: 'EUR',
  averagePerMonth: 10,
  grandTotal: total(60),
  monthTotals: [total(10), total(10), total(10), total(10), total(10), total(10)],
  rows: [
    line('Backup', [total(10), total(10), total(10), total(10), total(10), total(10)], total(60)),
  ],
}
const DATA = statistics({
  tables: [PLN, EUR],
  skipped: [{ serviceId: 'svc-Czynsz', counts: [0, 0, 1, 0, 0, 0] }],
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

function tableAt(index: number): HTMLElement {
  const table = screen.getAllByRole('table')[index]

  if (table === undefined) {
    throw new Error(`no table ${String(index)}`)
  }

  return table
}

function rowOf(root: HTMLElement, name: string): HTMLElement {
  const found = within(root).getByRole('rowheader', { name }).closest('tr')

  if (found === null) {
    throw new Error(`no row ${name}`)
  }

  return found
}

describe('the statistics tables', () => {
  it('has a real table per currency with row and column headers and totals', async () => {
    await openPayments('/payments/statistics', { statistics: DATA }, 'Czynsz')
    expect(screen.getAllByRole('table')).toHaveLength(2)
    const pln = tableAt(0)

    expect(within(pln).getByRole('columnheader', { name: 'Lip' })).toBeTruthy()
    expect(within(pln).getByRole('columnheader', { name: 'Razem' })).toBeTruthy()
    expect(within(pln).getByRole('rowheader', { name: 'Czynsz' })).toBeTruthy()
    const sum = rowOf(pln, 'Razem')

    expect(within(sum).getAllByRole('cell')).toHaveLength(7)
    expect(within(pln).getByText('Usługi · PLN')).toBeTruthy()
  })

  it('marks the one-off row, an ended service and a skipped month', async () => {
    await openPayments('/payments/statistics', { statistics: DATA }, 'Czynsz')
    const pln = tableAt(0)

    expect(within(pln).getByText('Jednorazowe')).toBeTruthy()
    expect(within(pln).getByText('bez usługi')).toBeTruthy()
    expect(within(pln).getByText('zakończona')).toBeTruthy()
    expect(within(pln).getByText('pom.')).toBeTruthy()
  })

  it('shows unknown amounts as such and incomplete sums with a mark', async () => {
    await openPayments('/payments/statistics', { statistics: DATA }, 'Czynsz')
    const pln = tableAt(0)
    const gym = within(pln)
      .getByRole('rowheader', { name: 'Siłownia' })
      .closest('tr') as HTMLElement

    expect(within(gym).getAllByText('kwota nieznana').length).toBe(2)
    expect(within(gym).queryByText('0,00')).toBeNull()
    expect(
      within(pln).getAllByText('suma niepełna: część kwot jest nieznana').length,
    ).toBeGreaterThan(0)
  })
})

describe('the links and the window', () => {
  it('links a service to its page', async () => {
    await openPayments('/payments/statistics', { statistics: DATA }, 'Czynsz')
    const link = screen.getAllByRole('link', { name: 'Czynsz' })[0]

    expect(link?.getAttribute('href')).toBe('/payments/services/svc-Czynsz')
  })
})

describe('the window moves', () => {
  it('moves six months both ways in the address', async () => {
    const { router, requests } = await openPayments(
      '/payments/statistics',
      { statistics: DATA },
      'Czynsz',
    )

    expect(callsTo(requests, STATISTICS_PATH)[0]).toEqual({})
    expect(screen.getByText('Lip – Gru 2026')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Wcześniejsze 6 miesięcy' }))
    await waitFor(() => {
      expect(router.state.location.search).toEqual({ from: '2026-01' })
    })
    expect(await screen.findByText('Sty – Cze 2026')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Późniejsze 6 miesięcy' }))
    await waitFor(() => {
      expect(router.state.location.search).toEqual({})
    })
    expect(callsTo(requests, STATISTICS_PATH).some((call) => call.from === '2026-01')).toBe(true)
  })
})

describe('the window limits', () => {
  it('cannot go past the month of today', async () => {
    await openPayments('/payments/statistics', { statistics: DATA }, 'Czynsz')
    const later = screen.getByRole('button', { name: 'Późniejsze 6 miesięcy' })

    expect(later.hasAttribute('disabled') || later.getAttribute('data-disabled') === 'true').toBe(
      true,
    )
  })

  it('reads the window and the filters from the address', async () => {
    const { requests } = await openPayments(
      '/payments/statistics?from=2026-01&tags=%5B%22a%22%5D&settle=%5B%22AUTO%22%5D',
      { statistics: DATA },
      'Czynsz',
    )

    expect(callsTo(requests, STATISTICS_PATH)[0]).toEqual({
      from: '2026-01',
      tagId: ['a'],
      settleMode: 'AUTO',
    })
  })
})

describe('the empty states', () => {
  it('says there are no statistics yet', async () => {
    await openPayments(
      '/payments/statistics',
      { statistics: statistics() },
      'Nie ma jeszcze statystyk',
    )
  })

  it('offers to clear filters that match nothing', async () => {
    const { router } = await openPayments(
      '/payments/statistics?methods=%5B%22cash%22%5D',
      { statistics: statistics() },
      'Nic nie pasuje do filtrów',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Wyczyść filtry' }))
    await waitFor(() => {
      expect(router.state.location.search).toEqual({})
    })
  })
})

describe('the failure', () => {
  it('shows a failure and loads again on retry', async () => {
    let calls = 0

    await openPayments(
      '/payments/statistics',
      {
        statistics: () => {
          calls += 1

          return calls === 1 ? { status: 500 } : { status: 200, data: DATA }
        },
      },
      'Nie udało się wczytać statystyk',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }))
    expect((await screen.findAllByRole('table')).length).toBe(2)
  })
})

describe('on a phone', () => {
  it('folds a service to its sum and opens it to its months, with no table', async () => {
    viewport(PHONE_WIDTH)
    await openPayments('/payments/statistics', { statistics: DATA }, 'Czynsz')
    expect(screen.queryByRole('table')).toBeNull()
    const head = screen.getByRole('button', { name: /Czynsz/ })

    expect(head.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(head)
    expect(head.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('Grudzień')).toBeTruthy()
    expect(screen.getByText('Lipiec')).toBeTruthy()
  })
})

describe('English', () => {
  it('speaks English', async () => {
    await openPayments('/payments/statistics', { statistics: DATA, language: 'EN' }, 'Czynsz')
    expect(await screen.findByText('Services · PLN')).toBeTruthy()
    expect(screen.getByText('Jul – Dec 2026')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Earlier 6 months' })).toBeTruthy()
  })
})
