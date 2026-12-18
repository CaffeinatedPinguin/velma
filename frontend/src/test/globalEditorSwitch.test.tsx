import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../app/i18n'
import { Language } from '../shared/i18n/language'
import { mockApi, restoreApi } from './apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from './apiAdapter'
import { createNotesApi, jsonBody, NOTE_1_ID, NOTE_LISTS_PATH, NOTES_PATH } from './notesApi'
import { renderApp } from './renderApp'
import { tasksResponder } from './tasksApi'
import { DESKTOP_WIDTH, viewport } from './viewport'

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
  viewport(DESKTOP_WIDTH)
})

const LANGUAGE_PATH = ['', 'api', 'v1', 'profile', 'language'].join('/')
const TIME_ZONE_PATH = ['', 'api', 'v1', 'profile', 'timezone'].join('/')
const SESSIONS_PATH = ['', 'api', 'v1', 'me', 'sessions'].join('/')

function combinedResponder(): ApiResponder {
  const notes = createNotesApi()
  const tasks = tasksResponder()
  return (request) => {
    if (request.url === LANGUAGE_PATH) {
      return { status: 200, data: { effectiveLanguage: 'PL', language: null } }
    }
    if (request.url === TIME_ZONE_PATH) {
      return { status: 200, data: { effectiveZone: 'Europe/Warsaw', zone: null } }
    }
    if (request.url === SESSIONS_PATH) {
      return { status: 200, data: [] }
    }
    const isNote =
      request.url === NOTES_PATH ||
      request.url.startsWith(`${NOTES_PATH}/`) ||
      request.url === NOTE_LISTS_PATH
    return isNote ? notes.respond(request) : tasks(request)
  }
}

async function clickAdd(header: HTMLElement, item: RegExp): Promise<void> {
  fireEvent.click(within(header).getByRole('button', { name: 'Dodaj' }))
  fireEvent.click(await screen.findByRole('menuitem', { name: item }))
}

async function answerDiscard(name: string): Promise<void> {
  const dialog = await screen.findByRole('dialog', { name: 'Odrzucić zmiany?' })
  fireEvent.click(within(dialog).getByRole('button', { name }))
}

function noteContent(): HTMLTextAreaElement {
  return screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Treść' })
}

function taskTitle(): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })
}

const APPEND_FAILURE: ApiReply = {
  status: 500,
  data: { status: 500, code: 'internal_error', detail: '', params: {}, errors: [] },
}

function appendRequests(requests: readonly ApiRequest[]): ApiRequest[] {
  return requests.filter(
    (request) => request.method === 'POST' && request.url.endsWith(`/${NOTE_1_ID}/append`),
  )
}

async function openNoteDetail(title: string): Promise<void> {
  fireEvent.click(await screen.findByText(title))
  await screen.findByRole('heading', { level: 2, name: title })
}

async function openAppendDialog(): Promise<HTMLElement> {
  fireEvent.click(screen.getByRole('button', { name: 'Doklej' }))
  return screen.findByRole('dialog', { name: 'Doklej do notatki' })
}

function submitFragment(dialog: HTMLElement, text: string): HTMLTextAreaElement {
  const field = within(dialog).getByRole<HTMLTextAreaElement>('textbox', { name: 'Fragment' })
  fireEvent.change(field, { target: { value: text } })
  fireEvent.click(within(dialog).getByRole('button', { name: 'Doklej' }))
  return field
}

interface AppendGate {
  readonly respond: ApiResponder
  readonly resolve: () => void
}

function gatedAppend(): AppendGate {
  const base = combinedResponder()
  let resolveAppend: (() => void) | undefined
  const respond: ApiResponder = (request) => {
    if (request.method === 'POST' && request.url.endsWith(`/${NOTE_1_ID}/append`)) {
      return new Promise<ApiReply>((resolve) => {
        resolveAppend = () => {
          resolve(base(request))
        }
      })
    }
    return base(request)
  }
  return {
    respond,
    resolve: () => {
      resolveAppend?.()
    },
  }
}

function failFirstAppend(): ApiResponder {
  const base = combinedResponder()
  let attempts = 0
  return (request) => {
    if (request.method === 'POST' && request.url.endsWith(`/${NOTE_1_ID}/append`)) {
      attempts += 1
      if (attempts === 1) {
        return APPEND_FAILURE
      }
    }
    return base(request)
  }
}

describe('appending with a delayed response', () => {
  it('locks the field while pending and keeps the submitted text', async () => {
    const gate = gatedAppend()
    const requests = mockApi(gate.respond)
    renderApp('/notes')
    await openNoteDetail('Plan na kwartał')
    const dialog = await openAppendDialog()
    const field = submitFragment(dialog, 'tekst w trakcie')
    await waitFor(() => {
      expect(field.readOnly).toBe(true)
    })
    fireEvent.change(field, { target: { value: 'zmiana w trakcie' } })
    expect(field.value).toBe('tekst w trakcie')

    act(() => {
      gate.resolve()
    })
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Doklej do notatki' })).toBeNull()
    })
    expect(jsonBody(appendRequests(requests)[0]).content).toBe('tekst w trakcie')
    expect(screen.getByTestId('appended-fragment').textContent).toBe('tekst w trakcie')
  })
})

describe('appending after a failed request', () => {
  it('keeps the original text and retry key', async () => {
    const requests = mockApi(failFirstAppend())
    renderApp('/notes')
    await openNoteDetail('Plan na kwartał')
    const dialog = await openAppendDialog()
    const field = submitFragment(dialog, 'tekst do ponowienia')
    const retry = await within(dialog).findByRole('button', { name: 'Spróbuj ponownie' })
    expect(field.value).toBe('tekst do ponowienia')
    expect(field.readOnly).toBe(false)
    fireEvent.click(retry)

    await waitFor(() => {
      expect(appendRequests(requests)).toHaveLength(2)
    })
    const [first, second] = appendRequests(requests).map((request) => jsonBody(request))
    expect([first?.content, second?.content]).toEqual([
      'tekst do ponowienia',
      'tekst do ponowienia',
    ])
    expect(first?.requestId).toBe(second?.requestId)
  })
})

describe('switching a changed note draft to a task editor', () => {
  it('asks before it drops the draft and keeps it on cancel', async () => {
    mockApi(combinedResponder())
    renderApp('/notes')
    await screen.findByRole('heading', { level: 1, name: 'Wszystkie notatki' })
    const header = await screen.findByRole('banner')
    await clickAdd(header, /Nowa notatka/)
    fireEvent.change(await screen.findByRole('textbox', { name: 'Treść' }), {
      target: { value: 'zmieniony szkic' },
    })
    await clickAdd(header, /Zadanie/)
    await answerDiscard('Anuluj')
    expect(noteContent().value).toBe('zmieniony szkic')

    await clickAdd(header, /Zadanie/)
    await answerDiscard('Odrzuć')
    expect(await screen.findByRole('heading', { name: 'Nowe zadanie' })).toBeTruthy()
    await waitFor(() => {
      expect(screen.queryByRole('textbox', { name: 'Treść' })).toBeNull()
    })
  })
})

describe('switching a changed task draft to a note editor', () => {
  it('asks before it drops the draft and keeps it on cancel', async () => {
    mockApi(combinedResponder())
    renderApp('/notes')
    await screen.findByRole('heading', { level: 1, name: 'Wszystkie notatki' })
    const header = await screen.findByRole('banner')
    await clickAdd(header, /Zadanie/)
    fireEvent.change(await screen.findByRole('textbox', { name: 'Tytuł' }), {
      target: { value: 'zmieniony szkic zadania' },
    })
    await clickAdd(header, /Nowa notatka/)
    await answerDiscard('Anuluj')
    expect(taskTitle().value).toBe('zmieniony szkic zadania')

    await clickAdd(header, /Nowa notatka/)
    await answerDiscard('Odrzuć')
    expect(await screen.findByRole('textbox', { name: 'Treść' })).toBeTruthy()
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Nowe zadanie' })).toBeNull()
    })
  })
})

describe('switching a task draft changed inside a sheet', () => {
  it('asks before dropping a due date chosen in the due sheet', async () => {
    mockApi(combinedResponder())
    renderApp('/notes')
    await screen.findByRole('heading', { level: 1, name: 'Wszystkie notatki' })
    const header = await screen.findByRole('banner')
    await clickAdd(header, /Zadanie/)
    await screen.findByRole('heading', { name: 'Nowe zadanie' })
    fireEvent.click(await screen.findByRole('button', { name: 'Termin: brak' }))
    const sheet = await screen.findByRole('dialog', { name: 'Ustaw termin' })
    fireEvent.click(within(sheet).getByRole('button', { name: 'Dziś' }))
    fireEvent.click(within(sheet).getByRole('button', { name: 'Gotowe' }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Ustaw termin' })).toBeNull()
    })

    await clickAdd(header, /Nowa notatka/)
    expect(await screen.findByRole('dialog', { name: 'Odrzucić zmiany?' })).toBeTruthy()
  })
})

describe('switching unchanged Add editors', () => {
  it('opens the note and task editors without a discard prompt', async () => {
    mockApi(combinedResponder())
    renderApp('/notes')
    await screen.findByRole('heading', { level: 1, name: 'Wszystkie notatki' })
    const header = await screen.findByRole('banner')
    await clickAdd(header, /Zadanie/)
    await screen.findByRole('heading', { name: 'Nowe zadanie' })
    await clickAdd(header, /Nowa notatka/)
    expect(await screen.findByRole('textbox', { name: 'Treść' })).toBeTruthy()
    expect(screen.queryByRole('dialog', { name: 'Odrzucić zmiany?' })).toBeNull()

    await clickAdd(header, /Zadanie/)
    expect(await screen.findByRole('heading', { name: 'Nowe zadanie' })).toBeTruthy()
    expect(screen.queryByRole('dialog', { name: 'Odrzucić zmiany?' })).toBeNull()
  })
})

describe('switching an unchanged task draft with a page edit beside it', () => {
  it('opens the note editor without asking about the routed page', async () => {
    mockApi(combinedResponder())
    renderApp('/settings')
    const zone = await screen.findByRole<HTMLInputElement>('combobox')
    const header = await screen.findByRole('banner')
    await clickAdd(header, /Zadanie/)
    await screen.findByRole('heading', { name: 'Nowe zadanie' })
    fireEvent.change(zone, { target: { value: 'America/New_York' } })

    await clickAdd(header, /Nowa notatka/)
    expect(await screen.findByRole('textbox', { name: 'Treść' })).toBeTruthy()
    expect(screen.queryByRole('dialog', { name: 'Odrzucić zmiany?' })).toBeNull()
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Nowe zadanie' })).toBeNull()
    })
  })
})
