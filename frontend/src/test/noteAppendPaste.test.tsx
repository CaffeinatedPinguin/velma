import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../app/i18n'
import { Language } from '../shared/i18n/language'
import { mockApi, restoreApi } from './apiAdapter'
import type { ApiRequest } from './apiAdapter'
import { openNote } from './noteEditor'
import { createNotesApi, jsonBody, NOTE_1_ID } from './notesApi'
import { renderApp } from './renderApp'
import { DESKTOP_WIDTH, viewport } from './viewport'

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
  Reflect.deleteProperty(navigator, 'clipboard')
})

function withClipboard(readText: () => Promise<string>): void {
  Object.defineProperty(navigator, 'clipboard', { value: { readText }, configurable: true })
}

async function openPasteButton(): Promise<HTMLElement> {
  renderApp('/notes')
  await openNote('Plan na kwartał')
  fireEvent.click(screen.getByRole('button', { name: 'Doklej' }))
  const dialog = await screen.findByRole('dialog', { name: 'Doklej do notatki' })
  return within(dialog).getByRole('button', { name: 'Wklej ze schowka' })
}

function appended(requests: readonly ApiRequest[]): ApiRequest | undefined {
  return requests.find((request) => request.url.endsWith(`/${NOTE_1_ID}/append`))
}

describe('appending from the clipboard', () => {
  it('appends what the clipboard holds', async () => {
    withClipboard(vi.fn().mockResolvedValue('ze schowka'))
    const requests = mockApi(createNotesApi().respond)
    fireEvent.click(await openPasteButton())

    await waitFor(() => {
      expect(appended(requests)).toBeDefined()
    })
    expect(jsonBody(appended(requests)).content).toBe('ze schowka')
  })

  it('says why nothing happened when the access is refused', async () => {
    withClipboard(vi.fn().mockRejectedValue(new Error('denied')))
    const requests = mockApi(createNotesApi().respond)
    fireEvent.click(await openPasteButton())

    expect(await screen.findByText(i18n.t('notes.append.pasteBlocked'))).toBeTruthy()
    expect(appended(requests)).toBeUndefined()
  })

  it('is disabled in a browser that cannot read the clipboard', async () => {
    const requests = mockApi(createNotesApi().respond)
    const button = await openPasteButton()
    expect(button.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(button)
    expect(appended(requests)).toBeUndefined()
  })
})
