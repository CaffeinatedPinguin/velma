import { fireEvent, screen, within } from '@testing-library/react'
import { vi } from 'vitest'
import { mockApi } from './apiAdapter'
import type { ApiRequest } from './apiAdapter'
import { card, method, methodsServer } from './paymentMethodsApi'
import type { MethodsServer } from './paymentMethodsApi'
import { renderApp } from './renderApp'
import type { RenderedApp } from './renderApp'

/** 23 December 2026: the limits are 23 January (one month) and 23 March (three months). */
export const NOW = new Date('2026-12-23T10:00:00Z')

export const RED_SOON = card('red', 'Karta główna', {
  month: 12,
  year: 2026,
  expiresOn: '2026-12-31',
})
export const ORANGE = card('orange', 'Wspólna', { month: 2, year: 2027, expiresOn: '2027-02-28' })
export const FAR = card('far', 'Firmowa', { month: 8, year: 2029, expiresOn: '2029-08-31' })
export const EXPIRED = card('old', 'Stara', { month: 11, year: 2026, expiresOn: '2026-11-30' })
export const SINGLE = card(
  'single',
  'Wirtualna',
  { month: 12, year: 2026, expiresOn: '2026-12-31' },
  { singleUse: true },
)
export const BANK = method({
  id: 'bank',
  type: 'BANK_ACCOUNT',
  name: 'Konto główne',
  bankName: 'Bank',
})
export const CASH = method({ id: 'cash', name: 'Gotówka' })
export const RETIRED = method({
  id: 'gone',
  type: 'BANK_ACCOUNT',
  name: 'Stary bank',
  retired: true,
})
export const ALL = [RED_SOON, ORANGE, FAR, EXPIRED, SINGLE, BANK, CASH, RETIRED]

export interface OpenedMethods extends RenderedApp {
  readonly requests: ApiRequest[]
  readonly server: MethodsServer
}

type Options = Parameters<typeof methodsServer>[0]

/** Only the date is faked: timers and the query client keep running. */
export function fakeToday(): void {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
}

export async function openMethods(
  methods: Options['methods'] = ALL,
  overrides: Options['overrides'] = {},
): Promise<OpenedMethods> {
  const server = methodsServer({ methods, overrides })
  const requests = mockApi(server.respond)
  const app = renderApp('/payments/methods')

  await screen.findByRole('button', { name: methods[0]?.name ?? 'Dodaj metodę' })

  return { ...app, requests, server }
}

export function row(name: string): HTMLElement {
  const item = screen.getByRole('button', { name }).closest('li')

  if (item === null) {
    throw new Error(`no row for ${name}`)
  }

  return item
}

/** The tone of the bar at the start of a row, or null when the row has none. */
export function bar(name: string): string | null {
  return row(name).querySelector('span[aria-hidden="true"]')?.getAttribute('data-tone') ?? null
}

export function addButton(): HTMLElement {
  const [button] = screen.getAllByRole('button', { name: 'Dodaj metodę' })

  if (button === undefined) {
    throw new Error('no add button')
  }

  return button
}

export function openRow(name: string): void {
  fireEvent.click(screen.getByRole('button', { name }))
}

export async function openNew(): Promise<HTMLElement> {
  fireEvent.click(addButton())

  return screen.findByRole('region', { name: 'Nowa metoda' })
}

export async function openEdit(name: string): Promise<HTMLElement> {
  openRow(name)

  return screen.findByRole('region', { name: 'Edytuj metodę' })
}

export function change(label: string, value: string, root: HTMLElement = document.body): void {
  fireEvent.change(within(root).getByLabelText(label), { target: { value } })
}

export function sentBody(requests: readonly ApiRequest[], httpMethod: string): unknown {
  const request = requests.find((candidate) => candidate.method === httpMethod)

  if (request === undefined) {
    throw new Error(`no ${httpMethod} request`)
  }

  return JSON.parse(String(request.data))
}
