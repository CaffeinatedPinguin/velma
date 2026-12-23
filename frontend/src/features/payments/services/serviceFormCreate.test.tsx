import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import { errorReply, METHODS_PATH } from '../../../test/paymentMethodsApi'
import { SERVICES_PATH, service } from '../../../test/paymentServicesApi'
import {
  change,
  click,
  isDisabled,
  valueOf,
  fakeToday,
  openServices,
  sent,
  tab,
} from '../../../test/paymentServicesScreen'
import { TAGS_PATH } from '../../../test/tagsApi'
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

async function openNew(overrides = {}): Promise<Awaited<ReturnType<typeof openServices>>> {
  const opened = await openServices(
    { services: [service()], ...overrides },
    '/payments/services/new',
    'Nowa usługa',
  )

  await screen.findByRole('region', { name: 'Nowa usługa' })

  return opened
}

function save(): void {
  click('Zapisz')
}

describe('a new service', () => {
  it('cannot be saved while the draft is empty', async () => {
    await openNew()
    expect(isDisabled('Zapisz')).toBe(true)
    change('Nazwa', 'Woda')
    expect(isDisabled('Zapisz')).toBe(false)
  })

  it('sends the typed fields and the rhythm, then opens the details of the new service', async () => {
    const { requests } = await openNew()

    change('Nazwa', '  Woda ')
    change('Kwota domyślna', '12,50')
    change('Waluta', 'pln')
    change('Co', '2')
    save()
    expect(await sent(requests, 'POST', SERVICES_PATH)).toMatchObject({
      title: 'Woda',
      type: 'BILL',
      settleMode: 'MANUAL',
      defaultAmount: 12.5,
      currency: 'PLN',
      schedule: { anchor: '2026-12-23', interval: 2, unit: 'MONTHS', variant: 'FIXED_DAY' },
    })
    expect(await screen.findByRole('region', { name: 'Woda' })).toBeTruthy()
  })
})

describe('the amount of a new service', () => {
  it('sends an empty amount as unknown, never as zero', async () => {
    const { requests } = await openNew()

    change('Nazwa', 'Woda')
    save()
    const body = (await sent(requests, 'POST', SERVICES_PATH)) as Record<string, unknown>

    expect(body.defaultAmount).toBeNull()
    expect(body.currency).toBeNull()
  })

  it('sends a typed zero as zero', async () => {
    const { requests } = await openNew()

    change('Nazwa', 'Woda')
    change('Kwota domyślna', '0')
    change('Waluta', 'PLN')
    save()
    expect(await sent(requests, 'POST', SERVICES_PATH)).toMatchObject({ defaultAmount: 0 })
  })

  it('asks for a currency when there is an amount', async () => {
    const { requests } = await openNew()

    change('Nazwa', 'Woda')
    change('Kwota domyślna', '12,50')
    save()
    expect(await screen.findByText('Kwota domyślna wymaga waluty.')).toBeTruthy()
    expect(
      requests.some((request) => request.method === 'POST' && request.url === SERVICES_PATH),
    ).toBe(false)
  })

  it('rejects an amount with three decimals and a malformed currency', async () => {
    await openNew()
    change('Kwota domyślna', '1,234')
    fireEvent.blur(screen.getByLabelText('Kwota domyślna'))
    await screen.findByText('Kwota ma najwyżej dwa miejsca po przecinku.')
    change('Waluta', 'ZL')
    fireEvent.blur(screen.getByLabelText('Waluta'))
    await screen.findByText('Waluta to trzy wielkie litery, na przykład PLN.')
  })
})

describe('the rest of a new service', () => {
  it('sends the chosen tags and the provider data', async () => {
    const { requests } = await openNew()

    change('Nazwa', 'Woda')
    fireEvent.click(tab('Dostawca i przelew'))
    change('Strona', 'https://woda.example')
    change('Odbiorca', 'Wodociągi')
    fireEvent.click(tab('Więcej'))
    fireEvent.click(within(screen.getByRole('tabpanel')).getByRole('combobox'))
    fireEvent.click(await screen.findByRole('option', { name: 'Finanse' }))
    save()
    expect(await sent(requests, 'POST', SERVICES_PATH)).toMatchObject({
      tagIds: ['tag-finance'],
      provider: { url: 'https://woda.example', recipient: 'Wodociągi', login: null },
    })
  })
})

describe('an error in another tab', () => {
  it('marks that tab with a count until it is fixed and opens the first tab with an error', async () => {
    const { requests } = await openNew()

    change('Nazwa', 'Woda')
    fireEvent.click(tab('Dostawca i przelew'))
    change('Strona', ['java', 'script:alert(1)'].join(''))
    fireEvent.click(tab('Dane'))
    save()
    // The first tab with an error opens: here it is the provider tab.
    const providerTab = await screen.findByRole('tab', {
      name: /^Dostawca i przelew/,
      selected: true,
    })

    expect(providerTab.getAttribute('data-error')).toBe('true')
    expect(within(providerTab).getByText('1')).toBeTruthy()
    expect(screen.getByText('Adres musi zaczynać się od http:// albo https://')).toBeTruthy()
    expect(requests.some((request) => request.method === 'POST')).toBe(false)
    change('Strona', 'https://woda.example')
    await waitFor(() => {
      expect(tab('Dostawca i przelew').getAttribute('data-error')).toBeNull()
    })
  })
})

describe('the marks of the tabs', () => {
  it('shows the mark on a tab that is not open while the first error tab is', async () => {
    await openNew()
    change('Strona', 'ftp://woda.example')
    save()
    // The name is empty (Dane) and the address is wrong (Dostawca): Dane opens, Dostawca is marked.
    expect(tab('Dane').getAttribute('aria-selected')).toBe('true')
    expect(tab('Dane').getAttribute('data-error')).toBe('true')
    expect(tab('Dostawca i przelew').getAttribute('data-error')).toBe('true')
    expect(tab('Więcej').getAttribute('data-error')).toBeNull()
    change('Nazwa', 'Woda')
    await waitFor(() => {
      expect(tab('Dane').getAttribute('data-error')).toBeNull()
    })
    expect(tab('Dostawca i przelew').getAttribute('data-error')).toBe('true')
  })
})

describe('an error the server points at', () => {
  it('lands on the field and opens its tab', async () => {
    const { requests } = await openNew({
      overrides: {
        [`POST ${SERVICES_PATH}`]: errorReply(400, 'payment_provider_url_invalid', [
          { pointer: '/provider/url', code: 'payment_provider_url_invalid', params: {} },
        ]),
      },
    })

    change('Nazwa', 'Woda')
    fireEvent.click(tab('Dostawca i przelew'))
    change('Strona', 'https://woda.example')
    fireEvent.click(tab('Dane'))
    save()
    await sent(requests, 'POST', SERVICES_PATH)
    expect(
      await screen.findByText('Podaj pełny adres strony zaczynający się od http:// albo https://.'),
    ).toBeTruthy()
    expect(tab('Dostawca i przelew').getAttribute('aria-selected')).toBe('true')
    expect(tab('Dostawca i przelew').getAttribute('data-error')).toBe('true')
    expect(screen.getByLabelText('Strona').getAttribute('aria-invalid')).toBe('true')
  })
})

describe('the server errors on other fields', () => {
  it('lands on the title of a rejected name and on the reminder days', async () => {
    await openNew({
      overrides: {
        [`POST ${SERVICES_PATH}`]: errorReply(400, 'validation_failed', [
          { pointer: '/title', code: 'payment_service_title_invalid', params: {} },
          {
            pointer: '/reminders/dueSoon/days',
            code: 'payment_reminder_override_invalid',
            params: {},
          },
        ]),
      },
    })
    change('Nazwa', 'Woda')
    save()
    expect(await screen.findByText('Nazwa usługi jest nieprawidłowa.')).toBeTruthy()
    expect(tab('Dane').getAttribute('data-error')).toBe('true')
    expect(tab('Więcej').getAttribute('data-error')).toBe('true')
  })

  it('shows a general failure when the error points at no field and keeps the draft', async () => {
    await openNew({ overrides: { [`POST ${SERVICES_PATH}`]: errorReply(500, 'internal_error') } })
    change('Nazwa', 'Woda')
    save()
    expect(await screen.findByText('Nie udało się zapisać')).toBeTruthy()
    expect(valueOf('Nazwa')).toBe('Woda')
  })
})

describe('the methods of the form', () => {
  const methods = [
    { id: 'transfer', type: 'BANK_ACCOUNT', name: 'Przelew', retired: false, singleUse: false },
    {
      id: 'once',
      type: 'CARD',
      name: 'Jednorazowa',
      retired: false,
      singleUse: true,
      lastFour: '1111',
    },
  ] as const

  it('does not offer a single-use card', async () => {
    await openNew({ methods })
    fireEvent.click(screen.getByRole('combobox', { name: 'Metoda domyślna' }))
    expect(await screen.findByRole('option', { name: 'Przelew' })).toBeTruthy()
    expect(screen.queryByRole('option', { name: /Jednorazowa/ })).toBeNull()
  })

  it('refreshes the lists of services, tags and methods after a save', async () => {
    const { requests } = await openNew({ methods })
    const count = (url: string): number =>
      requests.filter((request) => request.method === 'GET' && request.url === url).length
    const before = [SERVICES_PATH, TAGS_PATH, METHODS_PATH].map(count)

    change('Nazwa', 'Woda')
    save()
    await screen.findByRole('region', { name: 'Woda' })
    await waitFor(() => {
      const after = [SERVICES_PATH, TAGS_PATH, METHODS_PATH].map(count)

      after.forEach((value, index) => {
        expect(value).toBeGreaterThan(before[index] ?? 0)
      })
    })
  })
})
