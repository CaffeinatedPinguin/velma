import { cleanup, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Language } from '../shared/i18n/language'
import { mockApi, restoreApi } from '../test/apiAdapter'
import { renderApp } from '../test/renderApp'
import { LIST_WORK, taskListPath, taskListsResponder } from '../test/taskListsApi'
import i18n from './i18n'

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
  restoreApi()
})

describe('route states', () => {
  it('names an unknown address in the interface language', async () => {
    mockApi(taskListsResponder())
    renderApp('/nie-ma')

    expect(await screen.findByRole('heading', { name: 'Nie znaleziono' })).toBeTruthy()
  })

  it('offers a retry for a failed load without the API error text', async () => {
    const respond = taskListsResponder()

    mockApi((request) =>
      request.url === taskListPath(LIST_WORK.id)
        ? { status: 500, data: { status: 500 } }
        : respond(request),
    )
    renderApp(`/lists/${LIST_WORK.id}`)

    expect(await screen.findByText('Nie udało się wczytać strony')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Spróbuj ponownie' })).toBeTruthy()
    expect(document.body.textContent).not.toContain('internal_error')
  })
})
