import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import { NOW } from '../../../test/paymentMethodsScreen'
import { occurrencePath } from '../../../test/paymentOccurrencesApi'
import type { SettleItem } from '../../../test/paymentSettleApi'
import { openSession } from '../../../test/paymentSettleApi'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../../test/viewport'

const RENT: SettleItem = { id: 'rent', title: 'Czynsz', amount: 2450 }
const POWER: SettleItem = { id: 'power', title: 'Prąd', amount: 186.4 }
const REMINDER = `${occurrencePath('rent')}/reminder`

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

async function openDialog(): Promise<HTMLElement> {
  const step = await screen.findByRole('region', { name: 'Czynsz' })

  fireEvent.click(within(step).getByRole('button', { name: 'Przypomnij później' }))

  return screen.findByRole('dialog')
}

describe('"Przypomnij później" in the session', () => {
  it('refuses a date in the past and sends nothing', async () => {
    const { requests } = await openSession({ items: [RENT, POWER] })
    const dialog = await openDialog()

    fireEvent.change(within(dialog).getByLabelText('Data przypomnienia'), {
      target: { value: '2026-12-22' },
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Ustaw przypomnienie' }))
    expect(await within(dialog).findByText('Data nie może być w przeszłości.')).toBeTruthy()
    expect(requests.some((request) => request.url === REMINDER)).toBe(false)
  })

  it('saves the date, takes the item out of the queue and shows the next step', async () => {
    const { requests } = await openSession({ items: [RENT, POWER] })
    const dialog = await openDialog()

    fireEvent.change(within(dialog).getByLabelText('Data przypomnienia'), {
      target: { value: '2026-12-30' },
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Ustaw przypomnienie' }))
    expect(await screen.findByRole('region', { name: 'Prąd' })).toBeTruthy()
    const call = requests.find((request) => request.url === REMINDER)

    expect(JSON.parse(String(call?.data))).toEqual({ date: '2026-12-30' })
    expect(screen.queryByRole('button', { name: 'Przejdź do: Czynsz' })).toBeNull()
  })
})

describe('the reminded payment', () => {
  it('counts the reminded payment at the end', async () => {
    await openSession({ items: [RENT, POWER] })
    const dialog = await openDialog()

    fireEvent.click(within(dialog).getByRole('button', { name: 'Ustaw przypomnienie' }))
    const next = await screen.findByRole('region', { name: 'Prąd' })

    fireEvent.click(within(next).getByRole('button', { name: 'Pomiń' }))
    expect(await screen.findByText(/pominięte: 1 · z przypomnieniem: 1/)).toBeTruthy()
  })

  it('opens as a sheet on a phone', async () => {
    viewport(PHONE_WIDTH)
    await openSession({ items: [RENT, POWER] })
    const dialog = await openDialog()

    await waitFor(() => {
      expect(within(dialog).getByLabelText('Data przypomnienia')).toBeTruthy()
    })
  })
})
