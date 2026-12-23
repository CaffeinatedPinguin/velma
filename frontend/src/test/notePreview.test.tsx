import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../app/i18n'
import { Language } from '../shared/i18n/language'
import type { ApiRequest } from './apiAdapter'
import { mockApi, restoreApi } from './apiAdapter'
import { createNotesApi, jsonBody, NOTE_1_ID } from './notesApi'
import { renderApp } from './renderApp'
import { startEditing } from './startEditing'
import { DESKTOP_WIDTH, viewport } from './viewport'

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
})

async function openPreview(): Promise<readonly ApiRequest[]> {
  const requests = mockApi(createNotesApi().respond)

  renderApp('/notes')
  fireEvent.click(await screen.findByText('Plan na kwartał'))
  await screen.findByRole('button', { name: 'Edytuj' })

  return requests
}

function writes(requests: readonly ApiRequest[]): readonly ApiRequest[] {
  return requests.filter((request) => request.method === 'PUT')
}

async function pickInbox(): Promise<void> {
  fireEvent.click(screen.getByRole('button', { name: /^Lista: / }))
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Skrzynka' }))
}

describe('an opened note', () => {
  it('is read-only until Edytuj', async () => {
    await openPreview()
    expect(screen.queryByRole('textbox', { name: 'Treść' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Zapisz zmiany' })).toBeNull()

    await startEditing()
    expect(screen.getByRole('textbox', { name: 'Treść' })).toBeTruthy()
  })
})

describe('the list picked in the note editor', () => {
  it('is sent only after Zapisz', async () => {
    const requests = await openPreview()

    await startEditing()
    await pickInbox()
    expect(writes(requests)).toEqual([])

    fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }))
    await waitFor(() => {
      expect(writes(requests)).toHaveLength(1)
    })
    const [move] = writes(requests)

    expect(move?.url).toContain(`${NOTE_1_ID}/list`)
    expect(jsonBody(move)).toEqual({ listId: null })
  })
})
