import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import { NOW } from '../../../test/paymentMethodsScreen'
import { occurrence, occurrencePath, openOccurrence } from '../../../test/paymentOccurrencesApi'
import { DESKTOP_WIDTH, viewport } from '../../../test/viewport'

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

describe('the reminder of a payment', () => {
  it('is set from the menu and shown in the details', async () => {
    const { requests } = openOccurrence({ occurrence: occurrence() })

    await openMenu()
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Przypomnij później' }))
    const dialog = await screen.findByRole('dialog')

    fireEvent.change(within(dialog).getByLabelText('Data przypomnienia'), {
      target: { value: '2026-12-30' },
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Ustaw przypomnienie' }))
    expect(await screen.findByText('Przypomnienie')).toBeTruthy()
    expect(screen.getByText(/30 gru 2026/)).toBeTruthy()
    expect(requests.some((request) => request.url === `${occurrencePath()}/reminder`)).toBe(true)
  })

  it('is changed or cancelled from the menu once it is set', async () => {
    const { requests } = openOccurrence({
      occurrence: occurrence({ reminderDate: '2026-12-30' }),
    })

    await openMenu()
    expect(await screen.findByRole('menuitem', { name: 'Zmień przypomnienie' })).toBeTruthy()
    fireEvent.click(screen.getByRole('menuitem', { name: 'Anuluj przypomnienie' }))
    await waitFor(() => {
      expect(requests.some((request) => request.method === 'DELETE')).toBe(true)
    })
    await waitFor(() => {
      expect(screen.queryByText('Przypomnienie')).toBeNull()
    })
  })

  it('is not offered for a settled payment', async () => {
    openOccurrence({ occurrence: occurrence({ status: 'PAID_MANUAL', bucket: 'SETTLED' }) })
    await openMenu()
    expect(screen.queryByRole('menuitem', { name: 'Przypomnij później' })).toBeNull()
  })
})
