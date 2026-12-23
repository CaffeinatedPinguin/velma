import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import i18n from '../app/i18n'
import { Language } from '../shared/i18n/language'
import { mockApi, restoreApi } from './apiAdapter'
import type { ApiRequest, ApiResponder } from './apiAdapter'
import { renderApp } from './renderApp'
import { taskListsResponder } from './taskListsApi'
import { DESKTOP_WIDTH, setPrecisePointer, viewport } from './viewport'

/** Polish desktop is the default for every lists behaviour test. */
export function setUpTaskListsScreen(): void {
  beforeEach(async () => {
    await i18n.changeLanguage(Language.PL)
    setPrecisePointer(false)
    viewport(DESKTOP_WIDTH)
  })
  afterEach(() => {
    cleanup()
    restoreApi()
    setPrecisePointer(false)
    viewport(DESKTOP_WIDTH)
  })
}

export async function renderListsPage(
  responder: ApiResponder = taskListsResponder(),
): Promise<ApiRequest[]> {
  const requests = mockApi(responder)

  renderApp('/lists')
  await screen.findAllByText('Praca')

  return requests
}

export function openListMenu(name: string): void {
  fireEvent.click(screen.getByRole('button', { name: `Akcje listy „${name}”` }))
}
