import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { mockApi, restoreApi } from '../../../test/apiAdapter'
import { METHODS_PATH, errorReply, method, methodsServer } from '../../../test/paymentMethodsApi'
import { bar, CASH, fakeToday, openMethods, row } from '../../../test/paymentMethodsScreen'
import { renderApp } from '../../../test/renderApp'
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

describe('the expiry bar of a row', () => {
  it('is red when expired or within a month, orange within three months', async () => {
    await openMethods()
    expect(bar('Karta główna')).toBe('danger')
    expect(bar('Stara')).toBe('danger')
    expect(bar('Wspólna')).toBe('warning')
  })

  it('is absent for a far card, a single-use card and the other kinds', async () => {
    await openMethods()
    for (const quiet of ['Firmowa', 'Wirtualna', 'Konto główne', 'Gotówka']) {
      expect(bar(quiet)).toBeNull()
    }
  })
})

describe('the expiry text of a row', () => {
  it('always accompanies the bar', async () => {
    await openMethods()
    expect(within(row('Karta główna')).getAllByText('wygasa za 8 dni').length).toBeGreaterThan(0)
    expect(within(row('Wspólna')).getAllByText('wygasa za 67 dni').length).toBeGreaterThan(0)
    expect(within(row('Stara')).getAllByText('wygasła').length).toBeGreaterThan(0)
  })

  it('shows the single-use label and the details of each kind', async () => {
    await openMethods()
    expect(within(row('Wirtualna')).getByText('jednorazowa')).toBeTruthy()
    expect(within(row('Karta główna')).getAllByText(/•••• 4242 · ważna do 12\/2026/)).toHaveLength(
      2,
    )
    expect(within(row('Konto główne')).getAllByText('Bank').length).toBeGreaterThan(0)
  })
})

describe('the status switch', () => {
  it('lists the active methods first and counts them', async () => {
    await openMethods()
    expect(screen.queryByText('Stary bank')).toBeNull()
    expect(screen.getByText('7 aktywnych')).toBeTruthy()
  })

  it('switches to the retired methods', async () => {
    const { requests } = await openMethods()

    fireEvent.click(screen.getByRole('radio', { name: 'Wycofane' }))
    await screen.findByText('Stary bank')
    expect(screen.queryByRole('button', { name: 'Gotówka' })).toBeNull()
    expect(screen.getByText('1 wycofana')).toBeTruthy()
    const asked = requests.map((request) => request.params)

    expect(asked).toContainEqual({ retired: true, page: 0, size: 100 })
  })
})

describe('the empty and the error states', () => {
  it('says so when there are no methods, active or retired', async () => {
    mockApi(methodsServer({ methods: [] }).respond)
    renderApp('/payments/methods')
    expect(await screen.findByText('Nie masz jeszcze metod płatności')).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: 'Wycofane' }))
    expect(await screen.findByText('Brak wycofanych metod')).toBeTruthy()
  })

  it('shows a load error with a retry', async () => {
    let fail = true
    const server = methodsServer({ methods: [CASH] })

    mockApi((request) =>
      fail && request.url === METHODS_PATH
        ? errorReply(500, 'internal_error')
        : server.respond(request),
    )
    renderApp('/payments/methods')
    expect(await screen.findByText('Nie udało się wczytać metod')).toBeTruthy()
    fail = false
    fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }))
    expect(await screen.findByRole('button', { name: 'Gotówka' })).toBeTruthy()
  })
})

describe('the usage column', () => {
  it('says in how many services a method is the default, with Polish plurals', async () => {
    await openMethods([
      method({ id: 'a', name: 'Jedna', defaultServiceCount: 1 }),
      method({ id: 'b', name: 'Trzy', defaultServiceCount: 3 }),
      method({ id: 'c', name: 'Pięć', defaultServiceCount: 5 }),
      method({ id: 'd', name: 'Żadna' }),
    ])
    expect(within(row('Jedna')).getByText('domyślna w 1 usłudze')).toBeTruthy()
    expect(within(row('Trzy')).getByText('domyślna w 3 usługach')).toBeTruthy()
    expect(within(row('Pięć')).getByText('domyślna w 5 usługach')).toBeTruthy()
    expect(within(row('Żadna')).queryByText(/domyślna/)).toBeNull()
    expect(screen.getByText('Użycie')).toBeTruthy()
  })
})

describe('a retired single-use card', () => {
  it('shows when it was used, in the zone and language of the person', async () => {
    const spent = method({
      id: 'spent',
      type: 'CARD',
      name: 'Zużyta karta',
      lastFour: '3377',
      singleUse: true,
      retired: true,
      usedAt: '2026-01-02T10:00:00Z',
    })

    await openMethods([CASH, spent])
    fireEvent.click(screen.getByRole('radio', { name: 'Wycofane' }))
    await screen.findByRole('button', { name: 'Zużyta karta' })
    expect(
      within(row('Zużyta karta')).getAllByText(/•••• 3377 · zużyta 2 sty/).length,
    ).toBeGreaterThan(0)
  })
})
