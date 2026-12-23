import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { vi } from 'vitest'
import { mockApi } from './apiAdapter'
import type { ApiRequest } from './apiAdapter'
import { servicesServer } from './paymentServicesApi'
import type { ServicesServer } from './paymentServicesApi'
import { renderApp } from './renderApp'
import type { RenderedApp } from './renderApp'

/** 23 December 2026: the day the screens count the days to a due date from. */
export const NOW = new Date('2026-12-23T10:00:00Z')

export interface OpenedServices extends RenderedApp {
  readonly requests: ApiRequest[]
  readonly server: ServicesServer
}

type Options = Parameters<typeof servicesServer>[0]

/** Only the date is faked: timers and the query client keep running. */
export function fakeToday(): void {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
}

/** Renders the app at an address of the services and waits for the given text. */
export async function openServices(
  options: Options,
  path = '/payments/services',
  ready: string | RegExp = options.services[0]?.title ?? 'Dodaj usługę',
): Promise<OpenedServices> {
  const server = servicesServer(options)
  const requests = mockApi(server.respond)
  const app = renderApp(path)

  await screen.findAllByText(ready)

  return { ...app, requests, server }
}

export function row(title: string): HTMLElement {
  const item = screen.getByRole('button', { name: title }).closest('li')

  if (item === null) {
    throw new Error(`no row for ${title}`)
  }

  return item
}

/** The value of a text field, by its label. */
export function valueOf(label: string): string {
  const field = screen.getByLabelText(label)

  return field instanceof HTMLInputElement ? field.value : ''
}

/** Whether a button is disabled, by its name. */
export function isDisabled(name: string): boolean {
  const button = screen.getByRole('button', { name })

  return button instanceof HTMLButtonElement && button.disabled
}

export function change(label: string, value: string, root: HTMLElement = document.body): void {
  fireEvent.change(within(root).getByLabelText(label), { target: { value } })
}

export function click(name: string | RegExp, root: HTMLElement = document.body): void {
  fireEvent.click(within(root).getByRole('button', { name }))
}

/** A tab by the start of its name: a tab with errors adds a count and a hidden sentence. */
export function tab(name: string): HTMLElement {
  return screen.getByRole('tab', { name: new RegExp(`^${name}`) })
}

export function bodyOf(requests: readonly ApiRequest[], httpMethod: string, url?: string): unknown {
  const request = requests.find(
    (candidate) => candidate.method === httpMethod && (url === undefined || candidate.url === url),
  )

  if (request === undefined) {
    throw new Error(`no ${httpMethod} request`)
  }

  return typeof request.data === 'string' ? JSON.parse(request.data) : undefined
}

export async function sent(
  requests: readonly ApiRequest[],
  httpMethod: string,
  url?: string,
): Promise<unknown> {
  await waitFor(() => {
    expectRequest(requests, httpMethod, url)
  })

  return bodyOf(requests, httpMethod, url)
}

function expectRequest(requests: readonly ApiRequest[], httpMethod: string, url?: string): void {
  const found = requests.some(
    (candidate) => candidate.method === httpMethod && (url === undefined || candidate.url === url),
  )

  if (!found) {
    throw new Error(`no ${httpMethod} request yet`)
  }
}
