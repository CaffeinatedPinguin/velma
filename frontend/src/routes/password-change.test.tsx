import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../app/i18n'
import { Language } from '../shared/i18n/language'
import { operationPath } from '../shared/api'
import { apiKey, mockApi, restoreApi } from '../test/apiAdapter'
import type { ApiRequest, ApiResponder } from '../test/apiAdapter'
import { person } from '../test/personSession'
import { renderApp } from '../test/renderApp'
import type { RenderedApp } from '../test/renderApp'
import { DESKTOP_WIDTH, viewport } from '../test/viewport'

const ME_PATH = operationPath('getMe', {})
const CHANGE_PATH = operationPath('changeMyPassword', {})

function forcedChangeResponder(requests: ApiRequest[]): ApiResponder {
  let required = true

  return (request) => {
    requests.push(request)
    const key = apiKey(request.method, request.url)

    if (key === apiKey('GET', ME_PATH)) {
      return { status: 200, data: { ...person(), mustChangePassword: required } }
    }

    if (key === apiKey('POST', CHANGE_PATH)) {
      required = false

      return { status: 204 }
    }

    return { status: 204 }
  }
}

function fillPasswordForm(current: string, next: string): void {
  fireEvent.change(screen.getByLabelText(/^Obecne hasło/), { target: { value: current } })
  fireEvent.change(screen.getByLabelText(/^Nowe hasło/), { target: { value: next } })
  fireEvent.change(screen.getByLabelText(/^Powtórz nowe hasło/), { target: { value: next } })
}

async function openForcedPasswordChange(
  path: string,
  requests: ApiRequest[],
): Promise<RenderedApp> {
  mockApi(forcedChangeResponder(requests))
  const rendered = renderApp(path)

  await screen.findByRole('heading', { level: 1, name: 'Ustaw nowe hasło' })

  return rendered
}

function expectChangeRequest(requests: readonly ApiRequest[]): void {
  expect(requests).toContainEqual(
    expect.objectContaining({
      method: 'POST',
      url: CHANGE_PATH,
      data: JSON.stringify({ currentPassword: 'old password', newPassword: 'a-new-password-123' }),
    }),
  )
}

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
  viewport(DESKTOP_WIDTH)
})

describe('required password change', () => {
  it('sends protected app routes to the password screen and returns after success', async () => {
    const requests: ApiRequest[] = []
    const { router } = await openForcedPasswordChange('/today', requests)

    expect(screen.queryByRole('link', { name: 'Dziś' })).toBeNull()
    fillPasswordForm('old password', 'a-new-password-123')
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz nowe hasło' }))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/today')
    })
    expectChangeRequest(requests)
  })

  it('checks minimum length before sending the request', async () => {
    const requests: ApiRequest[] = []

    await openForcedPasswordChange('/change-password', requests)
    fillPasswordForm('old password', 'short')
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz nowe hasło' }))

    expect((await screen.findByRole('alert')).textContent).toContain('co najmniej 15 znaków')
    expect(requests.some((request) => request.url === CHANGE_PATH)).toBe(false)
  })

  it('checks the UTF-8 byte limit before sending the request', async () => {
    const requests: ApiRequest[] = []

    await openForcedPasswordChange('/change-password', requests)
    const tooManyBytes = '😀'.repeat(19)

    fillPasswordForm('old password', tooManyBytes)
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz nowe hasło' }))

    expect((await screen.findByRole('alert')).textContent).toContain('72 bajty w UTF-8')
    expect(requests.some((request) => request.url === CHANGE_PATH)).toBe(false)
  })
})
