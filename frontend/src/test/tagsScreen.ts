import { fireEvent, screen } from '@testing-library/react'
import { mockApi } from './apiAdapter'
import type { ApiReply, ApiRequest } from './apiAdapter'
import { renderApp } from './renderApp'
import { tagResponder } from './tagsApi'

export async function renderTags(
  overrides: Readonly<Record<string, ApiReply | Promise<ApiReply>>> = {},
): Promise<ApiRequest[]> {
  const requests = mockApi(tagResponder(undefined, overrides))

  renderApp('/tags')
  await screen.findByText('Dom')

  return requests
}

export async function openNewTag(): Promise<HTMLElement> {
  fireEvent.click(screen.getByRole('button', { name: 'Nowy tag' }))

  return screen.findByRole('dialog', { name: 'Nowy tag' })
}

export async function openRename(tagName = 'Dom'): Promise<HTMLElement> {
  fireEvent.click(screen.getByRole('button', { name: `Akcje tagu „${tagName}”` }))
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Zmień nazwę' }))

  return screen.findByRole('dialog', { name: 'Zmień nazwę tagu' })
}

export function sentBody(requests: readonly ApiRequest[], method: string): unknown {
  const request = requests.find((candidate) => candidate.method === method)

  if (request === undefined) {
    throw new Error(`Missing ${method} request`)
  }

  return JSON.parse(request.data as string)
}
