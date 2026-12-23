import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import { errorReply } from '../../../test/paymentMethodsApi'
import { historyPath, occurrence, service, servicePath } from '../../../test/paymentServicesApi'
import { click, fakeToday, openServices, row, tab } from '../../../test/paymentServicesScreen'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../../test/viewport'
import { occurrenceHref, serviceHref } from '../model'

const UNSAFE_URL = ['java', 'script:alert(1)'].join('')
const POWER = service()
const DETAIL = `/payments/services/${POWER.id}`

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

async function details(overrides = {}, path = DETAIL): Promise<HTMLElement> {
  await openServices({ services: [service(overrides)] }, path, 'Prąd')
  return screen.findByRole('region', { name: 'Prąd' })
}

describe('the data tab', () => {
  it('shows the service, the provider and the transfer data', async () => {
    const panel = await details()
    for (const text of [
      '186,40 zł',
      'co miesiąc, 10. dnia',
      'za 5 dni · 28 gru',
      'Ręczne',
      'Tak',
      'Licznik w mieszkaniu',
      'klient@example.com',
      '000123',
      '500 000 000',
      'Przykładowa Energia',
      'Prąd, klient 000123',
    ]) {
      expect(within(panel).getByText(text)).toBeTruthy()
    }
    expect(within(panel).getByText('Dom')).toBeTruthy()
    expect(within(panel).getByText('Rachunek · aktywna')).toBeTruthy()
  })
})

describe('the provider links', () => {
  it('opens the provider site in a new tab with rel noopener noreferrer', async () => {
    const panel = await details()
    const link = within(panel).getByRole('link', { name: /Otwórz stronę dostawcy/ })
    expect(link.getAttribute('href')).toBe('https://example.com')
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noopener noreferrer')
  })

  it('never makes a link of an address that is not http or https', async () => {
    const panel = await details({ provider: { url: UNSAFE_URL } })
    expect(within(panel).queryByRole('link', { name: /Otwórz stronę dostawcy/ })).toBeNull()
    expect(panel.querySelector('a[href^="java"]')).toBeNull()
    expect(within(panel).getByText(UNSAFE_URL)).toBeTruthy()
  })
})

describe('the transfer data', () => {
  it('copies the recipient, the account number and the transfer title', async () => {
    const panel = await details()
    for (const what of ['Odbiorca', 'Numer konta (IBAN)', 'Tytuł przelewu']) {
      expect(within(panel).getByRole('button', { name: `Kopiuj: ${what}` })).toBeTruthy()
    }
  })

  it('leaves out a block and a row that have no value', async () => {
    const panel = await details({ provider: {}, description: null, tags: [] })
    expect(within(panel).queryByText('Dostawca')).toBeNull()
    expect(within(panel).queryByText('Przelew', { selector: 'h3' })).toBeNull()
    expect(within(panel).queryByText('Opis')).toBeNull()
  })

  it('shows "kwota nieznana" for an unknown amount', async () => {
    const panel = await details({ defaultAmount: null })
    expect(within(panel).getByText('kwota nieznana')).toBeTruthy()
  })
})

describe('the renewals', () => {
  it('links the previous and the next renewal to their own details', async () => {
    const panel = await details({
      previous: { id: 'svc-before', title: 'Prąd 2025' },
      next: { id: 'svc-after', title: 'Prąd 2027' },
    })
    expect(within(panel).getByRole('link', { name: 'Prąd 2025' }).getAttribute('href')).toBe(
      serviceHref('svc-before'),
    )
    expect(within(panel).getByRole('link', { name: 'Prąd 2027' }).getAttribute('href')).toBe(
      serviceHref('svc-after'),
    )
  })
})

describe('the tabs', () => {
  it('offers Dane and Historia, and no Dokumenty until its API exists', async () => {
    await details()
    expect(tab('Dane')).toBeTruthy()
    expect(tab('Historia')).toBeTruthy()
    expect(screen.queryByRole('tab', { name: 'Dokumenty' })).toBeNull()
  })

  it('opens the details from a row and closes them again', async () => {
    await openServices({ services: [POWER] })
    fireEvent.click(screen.getByRole('button', { name: 'Prąd' }))
    const panel = await screen.findByRole('region', { name: 'Prąd' })
    fireEvent.click(within(panel).getByRole('button', { name: 'Zamknij' }))
    await waitFor(() => {
      expect(screen.queryByRole('region', { name: 'Prąd' })).toBeNull()
    })
  })
})

const HISTORY_STATUSES = [
  'EXPECTED',
  'PAID_MANUAL',
  'AUTO_SETTLED',
  'SKIPPED',
  'AWAITING_INVOICE',
] as const

const lines = Array.from({ length: 25 }, (_, index) =>
  occurrence(`occ-${String(index)}`, {
    dueDate: `2026-11-${String(25 - index).padStart(2, '0')}`,
    status: HISTORY_STATUSES[index] ?? 'EXPECTED',
    overdue: index === 0,
  }),
)

describe('the history tab', () => {
  it('lists the payments with their states, each one a link to its address', async () => {
    await openServices({ services: [POWER], history: { [POWER.id]: lines } }, DETAIL, 'Prąd')
    fireEvent.click(await screen.findByRole('tab', { name: 'Historia' }))
    const first = (await screen.findAllByRole('link', { name: /Po terminie/ }))[0]
    expect(first?.getAttribute('href')).toBe(occurrenceHref('occ-0'))
    for (const text of [
      'Zapłacone ręcznie',
      'Rozliczone przez Velmę',
      'Pominięte',
      'Czeka na fakturę',
      'Do zapłaty',
    ]) {
      expect(screen.getAllByText(text).length).toBeGreaterThan(0)
    }
  })
})

describe('the paging of the history', () => {
  it('adds the next page with "Pokaż kolejne" and then hides the button', async () => {
    const { requests } = await openServices(
      { services: [POWER], history: { [POWER.id]: lines } },
      DETAIL,
      'Prąd',
    )
    fireEvent.click(await screen.findByRole('tab', { name: 'Historia' }))
    await screen.findAllByRole('link', { name: /Po terminie/ })
    expect(screen.getAllByRole('link', { name: /zł/ })).toHaveLength(20)
    click('Pokaż kolejne')
    await waitFor(() => {
      expect(screen.getAllByRole('link', { name: /zł/ })).toHaveLength(25)
    })
    expect(screen.queryByRole('button', { name: 'Pokaż kolejne' })).toBeNull()
    expect(requests.filter((request) => request.url === historyPath(POWER.id))).toHaveLength(2)
  })

  it('says there are no payments yet', async () => {
    await openServices({ services: [POWER] }, DETAIL, 'Prąd')
    fireEvent.click(await screen.findByRole('tab', { name: 'Historia' }))
    await screen.findByText('Brak płatności')
  })
})

describe('the states of the history', () => {
  it('shows an error with a retry', async () => {
    await openServices(
      {
        services: [POWER],
        overrides: { [`GET ${historyPath(POWER.id)}`]: errorReply(500, 'internal_error') },
      },
      DETAIL,
      'Prąd',
    )
    fireEvent.click(await screen.findByRole('tab', { name: 'Historia' }))
    await screen.findByText('Nie udało się wczytać historii')
  })
})

describe('a service that is not there', () => {
  it('says so and goes back to the list', async () => {
    await openServices(
      {
        services: [POWER],
        overrides: { [`GET ${servicePath('gone')}`]: errorReply(404, 'payment_service_not_found') },
      },
      '/payments/services/gone',
      'Nie znaleziono usługi',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Wróć do listy' }))
    await waitFor(() => {
      expect(screen.queryByText('Nie znaleziono usługi')).toBeNull()
    })
    expect(row('Prąd')).toBeTruthy()
  })

  it('shows a retry when the load failed for another reason', async () => {
    await openServices(
      {
        services: [POWER],
        overrides: { [`GET ${servicePath('boom')}`]: errorReply(500, 'internal_error') },
      },
      '/payments/services/boom',
      'Nie udało się wczytać usługi',
    )
    expect(screen.getByRole('button', { name: 'Spróbuj ponownie' })).toBeTruthy()
  })
})

describe('the phone', () => {
  it('shows the details as their own screen with the same tabs', async () => {
    viewport(PHONE_WIDTH)
    await openServices({ services: [POWER] }, DETAIL, 'Prąd')
    expect(await screen.findByRole('tab', { name: 'Dane' })).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Historia' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Edytuj' })).toBeTruthy()
  })
})
