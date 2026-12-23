import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import { errorReply } from '../../../test/paymentMethodsApi'
import { NOW } from '../../../test/paymentMethodsScreen'
import { occurrence, occurrencePath, openOccurrence } from '../../../test/paymentOccurrencesApi'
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

async function openMenu(): Promise<void> {
  fireEvent.click(await screen.findByRole('button', { name: 'Akcje płatności' }))
}

function isCorrection(request: { method: string; url: string }): boolean {
  return request.method === 'PUT' && request.url === occurrencePath()
}

async function openEdit(): Promise<HTMLElement> {
  fireEvent.click(await screen.findByRole('button', { name: 'Edytuj' }))

  return screen.findByRole('region', { name: 'Edytuj płatność' })
}

describe('the menu', () => {
  it('skips an open payment and keeps its amount', async () => {
    const { requests } = openOccurrence({ occurrence: occurrence() })

    await openMenu()
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Pomiń' }))
    expect(await screen.findByText('Pominięte')).toBeTruthy()
    const call = requests.find((request) => request.url === `${occurrencePath()}/settle`)

    expect(JSON.parse(String(call?.data))).toEqual({ status: 'SKIPPED' })
  })

  it('reopens a skipped payment', async () => {
    const { requests } = openOccurrence({
      occurrence: occurrence({ status: 'SKIPPED', bucket: 'SKIPPED' }),
    })

    await openMenu()
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Wznów' }))
    await waitFor(() => {
      expect(requests.some((request) => request.url === `${occurrencePath()}/reopen`)).toBe(true)
    })
    expect(await screen.findByRole('button', { name: 'Rozlicz' })).toBeTruthy()
  })

  it('offers no delete for a scheduled payment, and no reopen for an open one', async () => {
    openOccurrence({ occurrence: occurrence() })
    await openMenu()
    expect(screen.queryByRole('menuitem', { name: 'Usuń płatność' })).toBeNull()
    expect(screen.queryByRole('menuitem', { name: 'Wznów' })).toBeNull()
  })
})

describe('the menu (2)', () => {
  it('says the payment is settled when skipping finds it settled', async () => {
    openOccurrence({
      occurrence: occurrence(),
      overrides: {
        [`POST ${occurrencePath()}/settle`]: errorReply(409, 'occurrence_already_settled'),
      },
    })
    await openMenu()
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Pomiń' }))
    expect(await screen.findByText('Płatność jest już rozliczona')).toBeTruthy()
  })

  it('deletes a one-off payment after one confirmation', async () => {
    const { requests } = openOccurrence({ occurrence: occurrence({ origin: 'ONE_OFF' }) })

    await openMenu()
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Usuń płatność' }))
    const dialog = await screen.findByRole('dialog')

    expect(within(dialog).getByText('Znikną też jej załączniki.')).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Usuń' }))
    await waitFor(() => {
      expect(requests.some((request) => request.method === 'DELETE')).toBe(true)
    })
  })
})

describe('the correction', () => {
  it('explains that clearing the due date waits for an invoice, and sends null', async () => {
    const { requests } = openOccurrence({ occurrence: occurrence() })
    const form = await openEdit()

    expect(within(form).getByText(/Usunięcie terminu zmienia status/)).toBeTruthy()
    fireEvent.change(within(form).getByLabelText('Termin'), { target: { value: '' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Zapisz' }))
    await waitFor(() => {
      expect(requests.some(isCorrection)).toBe(true)
    })
    const call = requests.find(isCorrection)

    expect(JSON.parse(String(call?.data))).toMatchObject({ amount: 2450, dueDate: null })
  })

  it('asks once when a changed draft is closed', async () => {
    openOccurrence({ occurrence: occurrence() })
    const form = await openEdit()

    fireEvent.change(within(form).getByLabelText('Notatka'), { target: { value: 'nowa' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Anuluj' }))
    expect(await screen.findByText('Odrzucić zmiany?')).toBeTruthy()
  })

  it('closes a clean form without a question', async () => {
    openOccurrence({ occurrence: occurrence() })
    const form = await openEdit()

    fireEvent.click(within(form).getByRole('button', { name: 'Anuluj' }))
    expect(screen.queryByText('Odrzucić zmiany?')).toBeNull()
    expect(await screen.findByRole('button', { name: 'Rozlicz' })).toBeTruthy()
  })
})

describe('the correction (2)', () => {
  it('works on a phone', async () => {
    viewport(PHONE_WIDTH)
    openOccurrence({ occurrence: occurrence() })
    const form = await openEdit()

    expect(within(form).getByLabelText('Kwota')).toBeTruthy()
  })
})
