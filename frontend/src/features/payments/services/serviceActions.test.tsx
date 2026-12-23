import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import { errorReply } from '../../../test/paymentMethodsApi'
import {
  jsonBody,
  renewalPath,
  schedulePath,
  service,
  servicePath,
} from '../../../test/paymentServicesApi'
import {
  change,
  click,
  fakeToday,
  isDisabled,
  openServices,
  sent,
  valueOf,
} from '../../../test/paymentServicesScreen'
import { DESKTOP_WIDTH, viewport } from '../../../test/viewport'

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

async function openMenu(options = {}): Promise<Awaited<ReturnType<typeof openServices>>> {
  const opened = await openServices({ services: [POWER], ...options }, DETAIL, 'Prąd')

  await screen.findByRole('region', { name: 'Prąd' })
  fireEvent.click(screen.getByRole('button', { name: /^Więcej: odnów/ }))

  return opened
}

async function choose(name: string): Promise<HTMLElement> {
  fireEvent.click(await screen.findByRole('menuitem', { name }))

  return screen.findByRole('dialog')
}

const ALLOWED = '2027-01-10'

async function openChange(allowed: string): Promise<Awaited<ReturnType<typeof openServices>>> {
  const opened = await openServices(
    {
      services: [POWER],
      onRequest: (request) => {
        const refused =
          request.url === schedulePath(POWER.id) && jsonBody(request).startsOn !== allowed

        return refused
          ? {
              status: 409,
              data: {
                status: 409,
                code: 'schedule_change_not_allowed',
                detail: 'x',
                params: { allowedDate: allowed },
                errors: [{ pointer: '/startsOn', code: 'schedule_change_not_allowed', params: {} }],
              },
            }
          : undefined
      },
    },
    `${DETAIL}/edit`,
    'Edytuj usługę',
  )

  await screen.findByRole('region', { name: 'Edytuj usługę' })

  return opened
}

describe('the schedule change', () => {
  it('is its own action in the form, and a plain save never sends the rhythm', async () => {
    const { requests } = await openChange(ALLOWED)

    change('Nazwa', 'Prąd 2')
    click('Zapisz')
    const body = (await sent(requests, 'PUT', servicePath(POWER.id))) as Record<string, unknown>

    expect(body).not.toHaveProperty('schedule')
    expect(body.title).toBe('Prąd 2')
    expect(requests.some((request) => request.url === schedulePath(POWER.id))).toBe(false)
  })
})

describe('the refused schedule change', () => {
  it('on 409 shows the allowed date and offers it, then changes the rhythm', async () => {
    const { requests } = await openChange(ALLOWED)

    click('Zmień rytm')
    const dialog = await screen.findByRole('dialog')

    change('Co', '2', dialog)
    change('Nowy rytm od', '2026-12-30', dialog)
    click('Zmień rytm', dialog)
    expect(
      await within(dialog).findByText('Nowy rytm może obowiązywać od 10 sty 2027'),
    ).toBeTruthy()
    expect(within(dialog).getByText('To najbliższy okres, który jeszcze nie powstał.')).toBeTruthy()
    click('Ustaw tę datę', dialog)
    expect(valueOf('Nowy rytm od')).toBe(ALLOWED)
    click('Zmień rytm', dialog)
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
    const bodies = requests
      .filter((request) => request.url === schedulePath(POWER.id))
      .map((request) => jsonBody(request))

    expect(bodies).toHaveLength(2)
    expect(bodies[1]).toEqual({
      interval: 2,
      unit: 'MONTHS',
      variant: 'FIXED_DAY',
      startsOn: ALLOWED,
    })
  })
})

describe('the renewal', () => {
  it('creates a new service prefilled from the old one and opens it', async () => {
    const { requests } = await openMenu()
    const dialog = await choose('Odnów usługę')

    expect(valueOf('Pierwszy termin nowej')).toBe('2026-12-28')
    change('Pierwszy termin nowej', '2027-01-10', dialog)
    click('Odnów', dialog)
    expect(await sent(requests, 'POST', renewalPath(POWER.id))).toMatchObject({
      title: 'Prąd',
      type: 'BILL',
      defaultAmount: 186.4,
      currency: 'PLN',
      defaultMethodId: 'transfer',
      tagIds: ['tag-home'],
      endDate: null,
      provider: { url: 'https://example.com', recipient: 'Przykładowa Energia' },
      schedule: { anchor: '2027-01-10', interval: 1, unit: 'MONTHS', variant: 'FIXED_DAY' },
    })
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
  })
})

describe('the renewal of a service with a retired method', () => {
  it('leaves the retired method out and says so', async () => {
    const retired = { id: 'old', name: 'Stary bank', retired: true, type: 'BANK_ACCOUNT' } as const
    const { requests } = await openMenu({ services: [service({ method: retired })] })
    const dialog = await choose('Odnów usługę')

    expect(within(dialog).getByRole('note').textContent).toContain('Stary bank')
    click('Odnów', dialog)
    expect(await sent(requests, 'POST', renewalPath(POWER.id))).toMatchObject({
      defaultMethodId: null,
    })
  })
})

describe('the second renewal', () => {
  it('says the service is already renewed on 409 and cannot be renewed twice', async () => {
    await openMenu({
      overrides: {
        [`POST ${renewalPath(POWER.id)}`]: errorReply(409, 'payment_service_already_renewed'),
      },
    })
    const dialog = await choose('Odnów usługę')

    click('Odnów', dialog)
    expect(await within(dialog).findByText('Ta usługa została już odnowiona.')).toBeTruthy()
    expect(isDisabled('Odnów')).toBe(true)
  })

  it('does not offer a renewal for a service that has one already', async () => {
    await openServices(
      { services: [service({ next: { id: 'svc-after', title: 'Prąd 2027' } })] },
      DETAIL,
      'Prąd',
    )
    await screen.findByRole('region', { name: 'Prąd' })
    fireEvent.click(screen.getByRole('button', { name: /^Więcej: odnów/ }))
    await screen.findByRole('menuitem', { name: 'Usuń usługę' })
    expect(screen.queryByRole('menuitem', { name: 'Odnów usługę' })).toBeNull()
  })
})

describe('the end and the cancelled renewal', () => {
  it('ends the service on the chosen date, keeping the other fields', async () => {
    const { requests } = await openMenu()
    const dialog = await choose('Zakończ usługę')

    change('Data końca', '2027-01-31', dialog)
    click('Zakończ', dialog)
    expect(await sent(requests, 'PUT', servicePath(POWER.id))).toMatchObject({
      title: 'Prąd',
      endDate: '2027-01-31',
      autoRenew: true,
    })
  })
})

describe('the cancelled renewal', () => {
  it('needs the date to cancel the renewal, then switches the renewal off', async () => {
    const { requests } = await openMenu()
    const dialog = await choose('Anuluj odnowienie')

    change('Dostęp do', '', dialog)
    click('Anuluj odnowienie', dialog)
    expect(await within(dialog).findByText('Data jest wymagana.')).toBeTruthy()
    expect(
      requests.some((request) => request.method === 'PUT' && request.url === servicePath(POWER.id)),
    ).toBe(false)
    change('Dostęp do', '2027-01-31', dialog)
    click('Anuluj odnowienie', dialog)
    expect(await sent(requests, 'PUT', servicePath(POWER.id))).toMatchObject({
      autoRenew: false,
      endDate: '2027-01-31',
    })
  })
})

describe('the deletion', () => {
  it('asks once, deletes and goes back to the list', async () => {
    const { requests } = await openMenu()
    const dialog = await choose('Usuń usługę')

    expect(within(dialog).getByText('Znikną też jej płatności i dokumenty.')).toBeTruthy()
    click('Usuń', dialog)
    await sent(requests, 'DELETE', servicePath(POWER.id))
    await screen.findByText('Nie masz jeszcze usług')
  })

  it('explains why a service with a newer renewal cannot be deleted', async () => {
    await openMenu({
      overrides: {
        [`DELETE ${servicePath(POWER.id)}`]: errorReply(409, 'payment_service_has_renewal'),
      },
    })
    const dialog = await choose('Usuń usługę')

    click('Usuń', dialog)
    expect(await screen.findByText('Nie można usunąć')).toBeTruthy()
    expect(screen.getByText('Usługi z nowszym odnowieniem nie można usunąć.')).toBeTruthy()
    click('Rozumiem')
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
  })
})
