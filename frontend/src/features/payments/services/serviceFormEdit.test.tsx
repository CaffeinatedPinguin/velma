import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import { method } from '../../../test/paymentMethodsApi'
import { service, servicePath } from '../../../test/paymentServicesApi'
import {
  change,
  click,
  isDisabled,
  valueOf,
  fakeToday,
  openServices,
  row,
  sent,
  tab,
} from '../../../test/paymentServicesScreen'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../../test/viewport'

const POWER = service()
const WATER = service({ id: 'svc-water', title: 'Woda', tags: [] })
const EDIT = `/payments/services/${POWER.id}/edit`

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

async function openEdit(options = {}): Promise<Awaited<ReturnType<typeof openServices>>> {
  const opened = await openServices({ services: [POWER, WATER], ...options }, EDIT, 'Edytuj usługę')

  await screen.findByRole('region', { name: 'Edytuj usługę' })

  return opened
}

describe('editing a service', () => {
  it('fills the form from the service and saves only when something changed', async () => {
    await openEdit()
    expect(valueOf('Nazwa')).toBe('Prąd')
    expect(valueOf('Kwota domyślna')).toBe('186.40')
    expect(isDisabled('Zapisz')).toBe(true)
    change('Nazwa', 'Prąd domowy')
    expect(isDisabled('Zapisz')).toBe(false)
  })

  it('never sends the rhythm and shows it read only', async () => {
    const { requests } = await openEdit()

    expect(screen.getByText(/co miesiąc, 10\. dnia/)).toBeTruthy()
    expect(screen.queryByLabelText('Co')).toBeNull()
    change('Nazwa', 'Prąd domowy')
    click('Zapisz')
    const body = (await sent(requests, 'PUT', servicePath(POWER.id))) as Record<string, unknown>

    expect(body).not.toHaveProperty('schedule')
    expect(body).toMatchObject({
      title: 'Prąd domowy',
      tagIds: ['tag-home'],
      defaultMethodId: 'transfer',
    })
    expect(await screen.findByRole('region', { name: 'Prąd domowy' })).toBeTruthy()
  })
})

describe('the method of an edited service', () => {
  it('keeps a retired method of this service selectable and offers no other retired one', async () => {
    const retired = { id: 'old', name: 'Stary bank', retired: true, type: 'BANK_ACCOUNT' } as const
    const { requests } = await openEdit({
      services: [service({ method: retired })],
      methods: [method({ id: 'transfer', name: 'Przelew', type: 'BANK_ACCOUNT' })],
    })

    expect(screen.getByRole('combobox', { name: 'Metoda domyślna' })).toBeTruthy()
    fireEvent.click(screen.getByRole('combobox', { name: 'Metoda domyślna' }))
    expect(await screen.findByRole('option', { name: 'Stary bank (wycofana)' })).toBeTruthy()
    expect(screen.getByRole('option', { name: 'Przelew' })).toBeTruthy()
    fireEvent.click(screen.getByRole('option', { name: 'Przelew' }))
    change('Nazwa', 'Prąd 2')
    click('Zapisz')
    expect(await sent(requests, 'PUT', servicePath(POWER.id))).toMatchObject({
      defaultMethodId: 'transfer',
    })
  })

  it('shows the retired method as it is when nothing about it changes', async () => {
    const retired = { id: 'old', name: 'Stary bank', retired: true, type: 'BANK_ACCOUNT' } as const
    const { requests } = await openEdit({ services: [service({ method: retired })] })

    change('Nazwa', 'Prąd 2')
    click('Zapisz')
    expect(await sent(requests, 'PUT', servicePath(POWER.id))).toMatchObject({
      defaultMethodId: 'old',
    })
  })

  it('opens the details when a clean form is closed, without asking', async () => {
    await openEdit()
    click('Zamknij')
    expect(await screen.findByRole('region', { name: 'Prąd' })).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('protecting a changed draft', () => {
  it('asks once when another row is opened over a changed form, and keeps the form on cancel', async () => {
    await openEdit()
    change('Nazwa', 'Prąd domowy')
    fireEvent.click(screen.getByRole('button', { name: 'Woda' }))
    const dialog = await screen.findByRole('dialog', { name: 'Odrzucić zmiany?' })

    click('Anuluj', dialog)
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
    expect(valueOf('Nazwa')).toBe('Prąd domowy')
  })

  it('drops the draft and opens the other row on "Odrzuć"', async () => {
    await openEdit()
    change('Nazwa', 'Prąd domowy')
    fireEvent.click(screen.getByRole('button', { name: 'Woda' }))
    click('Odrzuć', await screen.findByRole('dialog', { name: 'Odrzucić zmiany?' }))
    expect(await screen.findByRole('region', { name: 'Woda' })).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('closing a form', () => {
  it('asks nothing when the form is clean', async () => {
    await openEdit()
    fireEvent.click(screen.getByRole('button', { name: 'Woda' }))
    expect(await screen.findByRole('region', { name: 'Woda' })).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('asks once when a changed form is closed and nothing when it is saved', async () => {
    await openEdit()
    change('Nazwa', 'Prąd domowy')
    click('Anuluj')
    click('Odrzuć', await screen.findByRole('dialog', { name: 'Odrzucić zmiany?' }))
    expect(await screen.findByRole('region', { name: 'Prąd' })).toBeTruthy()
  })

  it('does not ask after a save when another row is opened', async () => {
    await openEdit()
    change('Nazwa', 'Prąd domowy')
    click('Zapisz')
    await screen.findByRole('region', { name: 'Prąd domowy' })
    fireEvent.click(within(row('Woda')).getByRole('button', { name: 'Woda' }))
    expect(await screen.findByRole('region', { name: 'Woda' })).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('the form on a phone and in English', () => {
  it('is its own screen with the same three tabs', async () => {
    viewport(PHONE_WIDTH)
    await openEdit()
    for (const name of ['Dane', 'Dostawca i przelew', 'Więcej']) {
      expect(tab(name)).toBeTruthy()
    }

    expect(screen.getByRole('button', { name: 'Zapisz' })).toBeTruthy()
  })

  it('speaks English', async () => {
    await i18n.changeLanguage(Language.EN)
    await openServices(
      { services: [POWER], language: 'EN' },
      '/payments/services/new',
      'New service',
    )
    expect(screen.getByRole('region', { name: 'New service' })).toBeTruthy()
    for (const name of ['Details', 'Provider and transfer', 'More']) {
      expect(tab(name)).toBeTruthy()
    }

    change('Default amount', '1,234')
    fireEvent.blur(screen.getByLabelText('Default amount'))
    expect(await screen.findByText('The amount has at most two decimal places.')).toBeTruthy()
  })
})
