import { cleanup, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import { NOW } from '../../../test/paymentMethodsScreen'
import { occurrence, openOccurrence, TRANSFER_PROVIDER } from '../../../test/paymentOccurrencesApi'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../../test/viewport'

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

async function panelOf(title = 'Czynsz'): Promise<HTMLElement> {
  return screen.findByRole('region', { name: title })
}

describe('the details of an open payment', () => {
  it('show the amount, the days to the due date and the status in words', async () => {
    openOccurrence({ occurrence: occurrence({ provider: TRANSFER_PROVIDER }) })
    const panel = await panelOf()

    expect(within(panel).getByText(/2\s450,00\s?zł/)).toBeTruthy()
    expect(within(panel).getByText('za 10 dni')).toBeTruthy()
    expect(within(panel).getByText('Do zapłaty')).toBeTruthy()
    expect(within(panel).getByRole('button', { name: 'Rozlicz' })).toBeTruthy()
  })

  it('show the transfer data with a copy button for each value', async () => {
    openOccurrence({ occurrence: occurrence({ provider: TRANSFER_PROVIDER }) })
    const panel = await panelOf()

    expect(within(panel).getByText('Przykładowa Spółdzielnia')).toBeTruthy()
    expect(within(panel).getByText('Numer konta (IBAN)')).toBeTruthy()
    expect(within(panel).getByRole('button', { name: 'Kopiuj: Odbiorca' })).toBeTruthy()
    expect(within(panel).getByRole('button', { name: 'Kopiuj: Numer konta (IBAN)' })).toBeTruthy()
    expect(within(panel).getByRole('button', { name: 'Kopiuj: Tytuł przelewu' })).toBeTruthy()
  })

  it('count the days after the due date of an overdue payment', async () => {
    openOccurrence({ occurrence: occurrence({ overdue: true, dueDate: '2026-12-20' }) })
    const panel = await panelOf()

    expect(within(panel).getByText('3 dni po terminie')).toBeTruthy()
    expect(within(panel).getByText('Po terminie')).toBeTruthy()
  })
})

describe('the details of an open payment (2)', () => {
  it('offer to fill in a payment that waits for an invoice', async () => {
    openOccurrence({
      occurrence: occurrence({
        status: 'AWAITING_INVOICE',
        bucket: 'AWAITING_INVOICE',
        amount: null,
        dueDate: null,
      }),
    })
    const panel = await panelOf()

    expect(within(panel).getByText('kwota nieznana')).toBeTruthy()
    expect(within(panel).getByText('bez terminu')).toBeTruthy()
    expect(within(panel).getByRole('button', { name: 'Uzupełnij' })).toBeTruthy()
  })
})

describe('the provider link', () => {
  it('opens an https address in a new tab without the opener', async () => {
    openOccurrence({ occurrence: occurrence({ provider: TRANSFER_PROVIDER }) })
    const link = await screen.findByRole('link', { name: 'https://provider.example.com/' })

    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noopener noreferrer')
  })

  it('is no link for any other scheme', async () => {
    openOccurrence({
      occurrence: occurrence({
        provider: { ...TRANSFER_PROVIDER, url: 'ftp://files.example.com/alert' },
      }),
    })
    const panel = await panelOf()

    expect(within(panel).queryByRole('link', { name: /files/ })).toBeNull()
    expect(within(panel).queryByText(/ftp/)).toBeNull()
  })
})

describe('a settled or skipped payment', () => {
  it('shows a paid payment with the day in the zone of the person', async () => {
    openOccurrence({
      occurrence: occurrence({
        status: 'PAID_MANUAL',
        bucket: 'SETTLED',
        paidAt: '2027-01-05T23:30:00Z',
      }),
    })
    const panel = await panelOf()

    expect(within(panel).getByText(/zapłacono 6 sty 2027/)).toBeTruthy()
    expect(within(panel).getByText('Zapłacone')).toBeTruthy()
    expect(within(panel).queryByRole('button', { name: 'Rozlicz' })).toBeNull()
  })

  it('says that velma settled an automatic payment', async () => {
    openOccurrence({
      occurrence: occurrence({
        status: 'AUTO_SETTLED',
        bucket: 'SETTLED',
        paidAt: '2027-01-02T08:00:00Z',
      }),
    })
    const panel = await panelOf()

    expect(within(panel).getByText(/velma rozliczyła płatność 2 sty 2027/)).toBeTruthy()
    expect(within(panel).getByText('Rozliczone automatycznie')).toBeTruthy()
  })
})

describe('a settled or skipped payment (2)', () => {
  it('never shows a skipped payment of unknown amount as paid zero', async () => {
    openOccurrence({
      occurrence: occurrence({ status: 'SKIPPED', bucket: 'SKIPPED', amount: null }),
    })
    const panel = await panelOf()

    expect(within(panel).getByText('kwota nieznana')).toBeTruthy()
    expect(within(panel).getByText('Pominięte')).toBeTruthy()
    expect(within(panel).queryByText(/0,00/)).toBeNull()
  })
})

describe('the states of loading', () => {
  it('shows the not found text of another person payment', async () => {
    openOccurrence({
      occurrence: occurrence(),
      overrides: {
        'GET /api/v1/payments/occurrences/occ-1': {
          status: 404,
          data: { status: 404, code: 'occurrence_not_found', detail: 'x', errors: [] },
        },
      },
    })
    expect(await screen.findByText('Nie znaleziono płatności')).toBeTruthy()
  })

  it('shows an error with a retry when the load fails', async () => {
    openOccurrence({
      occurrence: occurrence(),
      overrides: { 'GET /api/v1/payments/occurrences/occ-1': { status: 500 } },
    })
    expect(await screen.findByText('Nie udało się wczytać płatności')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Spróbuj ponownie' })).toBeTruthy()
  })
})

describe('the phone and English', () => {
  it('show the same panel on a phone', async () => {
    viewport(PHONE_WIDTH)
    openOccurrence({ occurrence: occurrence() })
    const panel = await panelOf()

    expect(within(panel).getByRole('button', { name: 'Rozlicz' })).toBeTruthy()
  })

  it('speak English', async () => {
    await i18n.changeLanguage(Language.EN)
    openOccurrence({ occurrence: occurrence({ provider: TRANSFER_PROVIDER }), language: 'EN' })
    const panel = await panelOf()

    expect(within(panel).getByText('in 10 days')).toBeTruthy()
    expect(within(panel).getByRole('button', { name: 'Settle' })).toBeTruthy()
    expect(within(panel).getByText('Recipient')).toBeTruthy()
  })
})
