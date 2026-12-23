import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import { callsTo, DASHBOARD_PATH } from '../../../test/paymentDashboardApi'
import { NOW } from '../../../test/paymentMethodsScreen'
import { occurrencePath } from '../../../test/paymentOccurrencesApi'
import type { SettleItem } from '../../../test/paymentSettleApi'
import { itemOf, openSession } from '../../../test/paymentSettleApi'
import { DESKTOP_WIDTH, viewport } from '../../../test/viewport'

const RENT: SettleItem = { id: 'rent', title: 'Czynsz', amount: 2450 }
const POWER: SettleItem = { id: 'power', title: 'Prąd', amount: 186.4 }
const DOMAIN: SettleItem = { id: 'domain', title: 'Domena', amount: 12, currency: 'EUR' }
const THREE = [RENT, POWER, DOMAIN]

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

function step(title: string): HTMLElement {
  return screen.getByRole('region', { name: title })
}

function queueTitles(): string[] {
  const list = within(screen.getByRole('region', { name: 'Kolejka' })).getAllByRole('button')

  return list.map((button) => button.getAttribute('aria-label') ?? '')
}

async function pay(title: string): Promise<void> {
  fireEvent.click(within(step(title)).getByRole('button', { name: 'Zapłacone' }))
  await waitFor(() => {
    expect(screen.queryByRole('region', { name: title })).toBeNull()
  })
}

describe('the first step', () => {
  it('shows the first payment, the progress and the whole queue', async () => {
    await openSession({ items: THREE })
    expect(screen.getByText('1 z 3 · rozliczone 0')).toBeTruthy()
    expect(within(step('Czynsz')).getByLabelText<HTMLInputElement>('Kwota').value).toBe('2450,00')
    expect(queueTitles()).toEqual(['Przejdź do: Czynsz', 'Przejdź do: Prąd', 'Przejdź do: Domena'])
    expect(screen.getByRole('progressbar', { name: 'Postęp sesji' })).toBeTruthy()
  })

  it('takes the queue of the month of today with the filters of the address', async () => {
    const { requests } = await openSession(
      { items: THREE },
      '/payments/settle?tags=%5B%22tag-home%22%5D',
    )

    expect(callsTo(requests, DASHBOARD_PATH)[0]).toMatchObject({ tagId: ['tag-home'] })
    expect(callsTo(requests, DASHBOARD_PATH)[0]).not.toHaveProperty('month')
  })

  it('shows the transfer data and a safe provider link', async () => {
    await openSession({ items: THREE })
    const panel = step('Czynsz')

    expect(within(panel).getByText('Przykładowa Spółdzielnia')).toBeTruthy()
    expect(within(panel).getByRole('button', { name: 'Kopiuj: Odbiorca' })).toBeTruthy()
    const link = within(panel).getByRole('link', { name: /Otwórz stronę dostawcy/ })

    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noopener noreferrer')
  })
})

describe('the actions of a step', () => {
  it('settles with the typed amount, then shows the next step once', async () => {
    const { requests } = await openSession({ items: THREE })

    await pay('Czynsz')
    expect(await screen.findByRole('region', { name: 'Prąd' })).toBeTruthy()
    const call = requests.find((request) => request.url === `${occurrencePath('rent')}/settle`)

    expect(JSON.parse(String(call?.data))).toMatchObject({ status: 'PAID_MANUAL', amount: 2450 })
    expect(screen.getByText('2 z 3 · rozliczone 1')).toBeTruthy()
    expect(queueTitles()).toEqual(['Przejdź do: Prąd', 'Przejdź do: Domena'])
  })

  it('skips a payment and keeps nothing but the skip', async () => {
    const { requests } = await openSession({ items: THREE })

    fireEvent.click(within(step('Czynsz')).getByRole('button', { name: 'Pomiń' }))
    expect(await screen.findByRole('region', { name: 'Prąd' })).toBeTruthy()
    const call = requests.find((request) => request.url === `${occurrencePath('rent')}/settle`)

    expect(JSON.parse(String(call?.data))).toEqual({ status: 'SKIPPED' })
  })

  it('postpones inside the session without saving and moves the item to the end', async () => {
    const { requests } = await openSession({ items: THREE })

    fireEvent.click(within(step('Czynsz')).getByRole('button', { name: 'Odłóż w sesji' }))
    expect(await screen.findByRole('region', { name: 'Prąd' })).toBeTruthy()
    expect(queueTitles()).toEqual(['Przejdź do: Prąd', 'Przejdź do: Domena', 'Przejdź do: Czynsz'])
    expect(requests.some((request) => request.method === 'POST')).toBe(false)
  })

  it('opens any item from the queue', async () => {
    await openSession({ items: THREE })
    fireEvent.click(screen.getByRole('button', { name: 'Przejdź do: Domena' }))
    expect(await screen.findByRole('region', { name: 'Domena' })).toBeTruthy()
  })
})

describe('the queue is fixed', () => {
  it('ignores a refetch that reorders or changes the month', async () => {
    const { server, queryClient } = await openSession({ items: THREE })

    server.setRows([])
    await queryClient.invalidateQueries({ queryKey: ['payments', 'dashboard'] })
    expect(queueTitles()).toHaveLength(3)
    await pay('Czynsz')
    await queryClient.invalidateQueries({ queryKey: ['payments', 'dashboard'] })
    expect(await screen.findByRole('region', { name: 'Prąd' })).toBeTruthy()
    expect(queueTitles()).toEqual(['Przejdź do: Prąd', 'Przejdź do: Domena'])
  })
})

describe('a cached month', () => {
  it('never starts the queue: it waits for an answer fetched after the screen opened', async () => {
    const opened = await openSession({ items: THREE }, '/payments', null)

    await screen.findAllByText('Czynsz')
    // Settled on another screen meanwhile: the cached month still lists it.
    opened.server.setRows([itemOf(POWER).row, itemOf(DOMAIN).row])
    await opened.router.navigate({ to: '/payments/settle' })
    expect(await screen.findByRole('region', { name: 'Prąd' })).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Czynsz' })).toBeNull()
    expect(queueTitles()).toEqual(['Przejdź do: Prąd', 'Przejdź do: Domena'])
  })

  it('shows the load error when the fresh fetch fails, even with a cached answer', async () => {
    const opened = await openSession({ items: THREE }, '/payments', null)

    await screen.findAllByText('Czynsz')
    opened.server.failDashboard(true)
    await opened.router.navigate({ to: '/payments/settle' })
    expect(await screen.findByText('Nie udało się wczytać kolejki')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Czynsz' })).toBeNull()
  })
})
