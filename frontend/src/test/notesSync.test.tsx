import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../app/i18n'
import type { NoteResponse } from '../shared/api/generated/types'
import { Language } from '../shared/i18n/language'
import { startEditing } from './startEditing'
import { mockApi, restoreApi } from './apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from './apiAdapter'
import { createNotesApi, jsonBody, NOTE_1_ID, NOTE_WORK, NOTES_PATH } from './notesApi'
import type { NotesApi } from './notesApi'
import { renderApp } from './renderApp'
import { DESKTOP_WIDTH, viewport } from './viewport'
import { appendedFragment } from './noteEditor'

const DETAIL_URL = `${NOTES_PATH}/${NOTE_1_ID}`

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
  viewport(DESKTOP_WIDTH)
})

function appendRequests(requests: readonly ApiRequest[]): ApiRequest[] {
  return requests.filter(
    (request) => request.method === 'POST' && request.url.endsWith(`/${NOTE_1_ID}/append`),
  )
}

function detailRequests(requests: readonly ApiRequest[]): ApiRequest[] {
  return requests.filter((request) => request.method === 'GET' && request.url === DETAIL_URL)
}

async function openDetail(title: string): Promise<void> {
  fireEvent.click(await screen.findByText(title))
  await screen.findByRole('button', { name: 'Edytuj' })
}

async function openEditor(): Promise<HTMLInputElement> {
  await openDetail('Plan na kwartał')
  await startEditing()

  return screen.findByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })
}

interface PendingUpdate {
  readonly respond: ApiResponder
  readonly resolve: (reply: ApiReply) => void
}

function pendingUpdate(api: NotesApi): PendingUpdate {
  let finish: (reply: ApiReply) => void = () => undefined
  const pending = new Promise<ApiReply>((resolve) => {
    finish = resolve
  })

  return {
    respond: (request) => (request.method === 'PUT' ? pending : api.respond(request)),
    resolve: (reply) => {
      finish(reply)
    },
  }
}

function expectPendingFields(save: HTMLButtonElement, title: HTMLInputElement): void {
  expect(title.readOnly).toBe(true)
  expect(screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Treść' }).readOnly).toBe(true)
  expect(save.disabled).toBe(true)
}

function clickTwice(button: HTMLElement): void {
  fireEvent.click(button)
  fireEvent.click(button)
}

async function openAppendDialog(): Promise<HTMLElement> {
  fireEvent.click(screen.getByRole('button', { name: 'Doklej' }))

  return screen.findByRole('dialog', { name: 'Doklej do notatki' })
}

function submitFragment(dialog: HTMLElement, text: string): void {
  fireEvent.change(within(dialog).getByRole('textbox', { name: 'Fragment' }), {
    target: { value: text },
  })
  fireEvent.click(within(dialog).getByRole('button', { name: 'Doklej' }))
}

describe('append keyboard shortcuts', () => {
  it('submits the fragment with Ctrl+Enter', async () => {
    const requests = mockApi(createNotesApi().respond)

    renderApp('/notes')
    await openDetail('Plan na kwartał')
    const dialog = await openAppendDialog()
    const field = within(dialog).getByRole('textbox', { name: 'Fragment' })

    fireEvent.change(field, { target: { value: 'skrótem' } })
    fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true })

    await waitFor(() => {
      expect(appendRequests(requests)).toHaveLength(1)
    })
    expect(jsonBody(appendRequests(requests)[0]).content).toBe('skrótem')
  })

  it('closes the composer with Escape', async () => {
    mockApi(createNotesApi().respond)
    renderApp('/notes')
    await openDetail('Plan na kwartał')
    const dialog = await openAppendDialog()
    const field = within(dialog).getByRole('textbox', { name: 'Fragment' })

    fireEvent.keyDown(field, { key: 'Escape' })

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Doklej do notatki' })).toBeNull()
    })
  })
})

describe('a stale detail refresh after append', () => {
  it('keeps the appended note when the refresh returns an older copy', async () => {
    const api = createNotesApi()
    const stale = api.state.notes.find((item) => item.id === NOTE_1_ID)

    if (stale === undefined) {
      throw new Error('missing fixture')
    }

    const respond: ApiResponder = (request) =>
      request.method === 'GET' && request.url === DETAIL_URL
        ? { status: 200, data: stale }
        : api.respond(request)
    const requests = mockApi(respond)

    renderApp('/notes')
    await openDetail('Plan na kwartał')
    const dialog = await openAppendDialog()

    submitFragment(dialog, 'nowy fragment')

    await waitFor(() => {
      expect(appendedFragment()).toBe('nowy fragment')
    })
    await waitFor(() => {
      expect(detailRequests(requests).length).toBeGreaterThanOrEqual(2)
    })
    expect(screen.getByTestId('note-content').textContent).toContain('nowy fragment')
    expect(appendedFragment()).toBe('nowy fragment')
  })
})

describe('an older append response over a newer detail', () => {
  it('is ignored before a refetch that returns the stale note', async () => {
    const api = createNotesApi()
    const newer: NoteResponse = {
      ...NOTE_WORK,
      content: 'najnowsza treść',
      updatedAt: '2026-12-20T08:00:00Z',
    }
    let detailCalls = 0
    const respond: ApiResponder = (request) => {
      if (request.method === 'GET' && request.url === DETAIL_URL) {
        detailCalls += 1

        return { status: 200, data: detailCalls === 1 ? newer : NOTE_WORK }
      }

      return api.respond(request)
    }
    const requests = mockApi(respond)

    renderApp('/notes')
    await openDetail('Plan na kwartał')
    expect(screen.getByTestId('note-content').textContent).toBe('najnowsza treść')
    const dialog = await openAppendDialog()

    submitFragment(dialog, 'stary fragment')

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Doklej do notatki' })).toBeNull()
    })
    expect(appendRequests(requests)).toHaveLength(1)
    expect(screen.getByTestId('note-content').textContent).toBe('najnowsza treść')
    await waitFor(() => {
      expect(detailRequests(requests).length).toBeGreaterThanOrEqual(2)
    })
    expect(screen.getByTestId('note-content').textContent).toBe('najnowsza treść')
  })
})

describe('saving a note that stays pending', () => {
  it('blocks a second save and makes fields read-only while the update is pending', async () => {
    const api = createNotesApi()
    const put = pendingUpdate(api)
    const requests = mockApi(put.respond)

    renderApp('/notes')
    const title = await openEditor()

    fireEvent.change(title, { target: { value: 'Nowy tytuł' } })
    const save = screen.getByRole<HTMLButtonElement>('button', { name: 'Zapisz zmiany' })

    clickTwice(save)

    await waitFor(() => {
      expect(requests.some((request) => request.method === 'PUT')).toBe(true)
    })
    expectPendingFields(save, title)
    expect(requests.filter((request) => request.method === 'PUT')).toHaveLength(1)

    put.resolve({
      status: 200,
      data: { ...NOTE_WORK, title: 'Nowy tytuł', updatedAt: '2026-12-16T08:00:00Z' },
    })
    await waitFor(() => {
      expect(screen.queryByRole('textbox', { name: 'Tytuł' })).toBeNull()
    })
  })
})
