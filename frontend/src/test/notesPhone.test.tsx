import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../app/i18n'
import { Language } from '../shared/i18n/language'
import { mockApi, restoreApi } from './apiAdapter'
import type { ApiRequest } from './apiAdapter'
import { createNotesApi, NOTES_PATH } from './notesApi'
import { renderApp } from './renderApp'
import { tasksResponder } from './tasksApi'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from './viewport'

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
  viewport(DESKTOP_WIDTH)
})

describe('note list filters', () => {
  it('has no tag filter and sends no tag query parameter', async () => {
    const requests = mockApi(createNotesApi().respond)
    renderApp('/notes')

    expect(await screen.findByText('Plan na kwartał')).toBeTruthy()
    expect(screen.queryByLabelText('Tagi')).toBeNull()
    const listRequest = requests.find(
      (request) => request.method === 'GET' && request.url === NOTES_PATH,
    )
    const params = (listRequest?.params ?? {}) as Record<string, unknown>
    expect(Object.keys(params).some((key) => key.toLowerCase().includes('tag'))).toBe(false)
  })
})

describe('the note screen on the phone', () => {
  it('opens details as a separate screen with the bottom bar and the two actions', async () => {
    viewport(PHONE_WIDTH)
    mockApi(createNotesApi().respond)
    renderApp('/notes')
    fireEvent.click(await screen.findByText('Plan na kwartał'))
    await screen.findByRole('heading', { level: 2, name: 'Plan na kwartał' })

    expect(screen.queryByRole('heading', { level: 1, name: 'Wszystkie notatki' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Przypięte' })).toBeNull()
    expect(screen.getByRole('contentinfo')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Doklej' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Edytuj' })).toBeTruthy()
  })

  it('opens the editor full screen without the bottom bar and returns to details', async () => {
    viewport(PHONE_WIDTH)
    mockApi(createNotesApi().respond)
    renderApp('/notes')
    fireEvent.click(await screen.findByText('Plan na kwartał'))
    await screen.findByRole('heading', { level: 2, name: 'Plan na kwartał' })
    fireEvent.click(screen.getByRole('button', { name: 'Edytuj' }))
    await screen.findByRole('textbox', { name: 'Tytuł' })

    expect(screen.getByText('Edytuj notatkę')).toBeTruthy()
    expect(screen.queryByRole('heading', { level: 1, name: 'Wszystkie notatki' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Przypięte' })).toBeNull()
    expect(screen.queryByRole('contentinfo')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Anuluj' }))
    await waitFor(() => {
      expect(screen.getByRole('contentinfo')).toBeTruthy()
    })
    expect(screen.getByRole('heading', { level: 2, name: 'Plan na kwartał' })).toBeTruthy()
  })
})

describe('active module navigation', () => {
  it('shows only the notes navigation in the desktop sidebar', async () => {
    mockApi(createNotesApi().respond)
    renderApp('/notes')

    expect(await screen.findByRole('link', { name: 'Wszystkie notatki' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Zadania' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Notatki' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Nadchodzące' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Dziś' })).toBeNull()
  })

  it('shows only the task navigation on a task page', async () => {
    mockApi(tasksResponder())
    renderApp('/today')

    expect(await screen.findByRole('link', { name: 'Nadchodzące' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Wszystkie notatki' })).toBeNull()
  })

  it('shows only the notes navigation in the phone More sheet', async () => {
    viewport(PHONE_WIDTH)
    mockApi(createNotesApi().respond)
    renderApp('/notes')
    await screen.findByRole('heading', { level: 1, name: 'Wszystkie notatki' })
    const footer = await screen.findByRole('contentinfo')
    fireEvent.click(within(footer).getByRole('button', { name: 'Więcej' }))
    const sheet = await screen.findByRole('dialog', { name: 'Więcej' })

    expect(await within(sheet).findByRole('link', { name: 'Wszystkie notatki' })).toBeTruthy()
    expect(within(sheet).getByRole('link', { name: 'Skrzynka' })).toBeTruthy()
    expect(within(sheet).queryByRole('link', { name: 'Nadchodzące' })).toBeNull()
    expect(within(sheet).queryByRole('link', { name: 'Dziś' })).toBeNull()
    expect(within(sheet).getByRole('link', { name: 'Notatki' })).toBeTruthy()
    expect(within(sheet).getByRole('link', { name: 'Zadania' })).toBeTruthy()
  })
})

describe('the desktop notes list request', () => {
  it('does not include tag parameters after changing filters', async () => {
    const requests = mockApi(createNotesApi().respond)
    renderApp('/notes')
    await screen.findByText('Plan na kwartał')
    fireEvent.click(screen.getByRole('button', { name: 'Przypięte' }))
    await waitFor(() => {
      expect(
        requests.some(
          (request) =>
            request.method === 'GET' &&
            request.url === NOTES_PATH &&
            (request.params as { pinned?: boolean } | undefined)?.pinned === true,
        ),
      ).toBe(true)
    })
    const tagParameterRequests = requests.filter((request: ApiRequest) => {
      const params = (request.params ?? {}) as Record<string, unknown>
      return request.url === NOTES_PATH && Object.keys(params).some((key) => key.includes('tag'))
    })
    expect(tagParameterRequests).toHaveLength(0)
  })
})
