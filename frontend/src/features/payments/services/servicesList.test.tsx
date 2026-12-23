import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import { errorReply } from '../../../test/paymentMethodsApi'
import { SERVICES_PATH, service } from '../../../test/paymentServicesApi'
import { fakeToday, openServices, row } from '../../../test/paymentServicesScreen'
import { DESKTOP_WIDTH, viewport } from '../../../test/viewport'

const POWER = service()
const NO_AMOUNT = service({
  id: 'svc-gas',
  title: 'Gaz',
  defaultAmount: null,
  nextDueDate: null,
  schedule: {
    anchor: '2026-01-05',
    effectiveFrom: '2026-01-05',
    interval: 2,
    unit: 'MONTHS',
    variant: 'UNTIL_INVOICE',
  },
  tags: [],
})
const OLD = service({
  id: 'svc-old',
  title: 'Gazeta',
  type: 'SUBSCRIPTION',
  state: 'ENDED',
  endDate: '2026-10-31',
  nextDueDate: null,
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

describe('the services table', () => {
  it('shows the columns of the mockup with the days to the next date', async () => {
    await openServices({ services: [POWER, NO_AMOUNT] })
    const power = row('Prąd')

    expect(within(power).getByText('za 5 dni · 28 gru')).toBeTruthy()
    expect(within(power).getAllByText('Rachunek').length).toBeGreaterThan(0)
    expect(within(power).getAllByText('co miesiąc').length).toBeGreaterThan(0)
    expect(within(power).getAllByText('Przelew').length).toBeGreaterThan(0)
    expect(within(power).getByText('Dom')).toBeTruthy()
    for (const header of ['Nazwa', 'Typ', 'Rytm', 'Następny termin', 'Metoda', 'Kwota']) {
      expect(screen.getByText(header)).toBeTruthy()
    }
  })

  it('says "do faktury" and "kwota nieznana", never zero, for an unknown amount', async () => {
    await openServices({ services: [POWER, NO_AMOUNT] })
    const gas = row('Gaz')

    expect(within(gas).getByText('do faktury')).toBeTruthy()
    expect(within(gas).getByText('kwota nieznana')).toBeTruthy()
    expect(within(gas).getAllByText('co 2 miesiące').length).toBeGreaterThan(0)
  })
})

describe('the narrow container', () => {
  it('keeps the name, the date and the amount in a narrow container', async () => {
    await openServices({ services: [POWER] })
    const cells = [...row('Prąd').querySelectorAll('span[data-extra]')].map(
      (cell) => cell.textContent,
    )

    // The type, the rhythm and the method are the extra cells; the other three stay.
    expect(cells.some((text) => text === 'Rachunek')).toBe(true)
    expect(cells.some((text) => text.includes('28 gru'))).toBe(false)
    expect(cells.some((text) => text.includes('186'))).toBe(false)
  })

  it('marks an ended service with its end date in the status filter "Zakończone"', async () => {
    await openServices({ services: [POWER, OLD] })
    expect(screen.queryByText('Gazeta')).toBeNull()
    fireEvent.click(screen.getByRole('radio', { name: 'Zakończone' }))
    await screen.findByRole('button', { name: 'Gazeta' })
    expect(within(row('Gazeta')).getByText('zakończona 31 paź')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Prąd' })).toBeNull()
  })
})

describe('the status switch', () => {
  it('lists every service under "Wszystkie" and counts them', async () => {
    await openServices({ services: [POWER, OLD] })
    expect(screen.getByText('1 aktywna')).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: 'Wszystkie' }))
    await screen.findByRole('button', { name: 'Gazeta' })
    expect(screen.getByText('2 usługi')).toBeTruthy()
  })
})

describe('the states of the list', () => {
  it('invites to add the first service when there is none', async () => {
    await openServices({ services: [] }, '/payments/services', 'Nie masz jeszcze usług')
    expect(screen.getAllByRole('button', { name: 'Dodaj usługę' }).length).toBeGreaterThan(0)
  })

  it('says there are no ended services', async () => {
    await openServices({ services: [POWER] })
    fireEvent.click(screen.getByRole('radio', { name: 'Zakończone' }))
    await screen.findByText('Brak zakończonych usług')
  })

  it('shows an error with a retry', async () => {
    const { requests } = await openServices(
      {
        services: [POWER],
        overrides: { [`GET ${SERVICES_PATH}`]: errorReply(500, 'internal_error') },
      },
      '/payments/services',
      'Nie udało się wczytać usług',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }))
    await waitFor(() => {
      expect(requests.filter((request) => request.url === SERVICES_PATH).length).toBeGreaterThan(1)
    })
  })
})

function settleFilter(): HTMLElement {
  const input = screen
    .getAllByLabelText('Rozliczanie')
    .find((element) => element.tagName === 'INPUT')

  if (input === undefined) {
    throw new Error('no settlement filter')
  }

  return input
}

describe('the filters', () => {
  it('narrow the list by the settlement mode and clear again', async () => {
    const auto = service({ id: 'svc-auto', title: 'Internet', settleMode: 'AUTO' })

    await openServices({ services: [POWER, auto] })
    fireEvent.click(settleFilter())
    fireEvent.click(await screen.findByRole('option', { name: 'Automatyczne' }))
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Prąd' })).toBeNull()
    })
    expect(screen.getByRole('button', { name: 'Internet' })).toBeTruthy()
  })

  it('offers to clear filters that match nothing', async () => {
    await openServices({ services: [POWER] })
    fireEvent.click(settleFilter())
    fireEvent.click(await screen.findByRole('option', { name: 'Automatyczne' }))
    await screen.findByText('Nic nie pasuje do filtrów')
    fireEvent.click(screen.getByRole('button', { name: 'Wyczyść filtry' }))
    expect(await screen.findByRole('button', { name: 'Prąd' })).toBeTruthy()
  })
})

describe('the status and the filters in the address', () => {
  it('keep the ended list while a service is opened and closed', async () => {
    await openServices({ services: [POWER, OLD] }, '/payments/services?state=ENDED', 'Gazeta')
    expect(screen.queryByRole('button', { name: 'Prąd' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Gazeta' }))
    const panel = await screen.findByRole('region', { name: 'Gazeta' })

    expect(row('Gazeta').getAttribute('data-selected')).toBe('true')
    expect(screen.getByRole('radio', { name: 'Zakończone' }).hasAttribute('checked')).toBe(true)
    fireEvent.click(within(panel).getByRole('button', { name: 'Zamknij' }))
    await waitFor(() => {
      expect(screen.queryByRole('region', { name: 'Gazeta' })).toBeNull()
    })
    expect(screen.getByRole('button', { name: 'Gazeta' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Prąd' })).toBeNull()
  })

  it('write the chosen status and filter to the address', async () => {
    const { router } = await openServices({ services: [POWER, OLD] })

    fireEvent.click(screen.getByRole('radio', { name: 'Zakończone' }))
    await waitFor(() => {
      expect(router.state.location.search).toMatchObject({ state: 'ENDED' })
    })
    await screen.findByRole('button', { name: 'Gazeta' })
    fireEvent.click(settleFilter())
    fireEvent.click(await screen.findByRole('option', { name: 'Ręczne' }))
    await waitFor(() => {
      expect(router.state.location.search).toMatchObject({ state: 'ENDED', settle: ['MANUAL'] })
    })
  })
})
