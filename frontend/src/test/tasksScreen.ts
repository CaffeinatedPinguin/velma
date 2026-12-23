import { cleanup, screen } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'
import i18n from '../app/i18n'
import { Language } from '../shared/i18n/language'
import { mockApi, restoreApi } from './apiAdapter'
import type { ApiRequest, ApiResponder } from './apiAdapter'
import { renderApp } from './renderApp'
import { FROZEN_NOW, tasksResponder } from './tasksApi'
import { DESKTOP_WIDTH, viewport } from './viewport'

/** Polish desktop with the business date frozen at the fixture day. */
export function setUpTaskScreens(): void {
  beforeEach(async () => {
    await i18n.changeLanguage(Language.PL)
    viewport(DESKTOP_WIDTH)
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(FROZEN_NOW))
  })
  afterEach(() => {
    cleanup()
    restoreApi()
    vi.useRealTimers()
    viewport(DESKTOP_WIDTH)
  })
}

export function renderTaskScreen(
  path: string,
  responder: ApiResponder = tasksResponder(),
): ApiRequest[] {
  const requests = mockApi(responder)

  renderTaskRoute(path)

  return requests
}

/** Renders the route when the test has already installed its own adapter. */
export function renderTaskRoute(path: string): void {
  renderApp(path)
}

export async function findTodayHeading(): Promise<HTMLElement> {
  return screen.findByRole('heading', { level: 1, name: 'Dziś' })
}
