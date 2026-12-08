import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ApiRequest } from '../../test/apiAdapter'
import { mockApi } from '../../test/apiAdapter'
import { internalFailure } from '../../test/taskListsApi'
import { TASKS_PATH, tasksResponder } from '../../test/tasksApi'
import { setUpTaskScreens } from '../../test/tasksScreen'
import { PHONE_WIDTH, viewport } from '../../test/viewport'
import { renderApp } from '../../test/renderApp'
import type { ApiResponder } from '../../test/apiAdapter'

const NEW_TITLE = 'Kupić mleko'

function findPost(requests: readonly ApiRequest[]): ApiRequest | undefined {
  return requests.find((request) => request.method === 'POST' && request.url === TASKS_PATH)
}

async function openDesktopCreateWith(responder: ApiResponder): Promise<ApiRequest[]> {
  const requests = mockApi(responder)
  renderApp('/today')
  const header = await screen.findByRole('banner')
  fireEvent.click(within(header).getByRole('button', { name: 'Dodaj' }))
  fireEvent.click(await screen.findByRole('menuitem', { name: /Zadanie/ }))
  await screen.findByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })
  return requests
}

function openDesktopCreate(): Promise<ApiRequest[]> {
  return openDesktopCreateWith(tasksResponder())
}

setUpTaskScreens()

describe('the global Add on desktop', () => {
  it('opens the empty editor with the title focused and no delete action', async () => {
    await openDesktopCreate()

    const title = screen.getByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })
    expect(title.value).toBe('')
    expect(document.activeElement).toBe(title)
    expect(screen.getByRole('heading', { name: 'Nowe zadanie' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Lista: Skrzynka' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Usuń' })).toBeNull()
  })

  it('shares the inspector layout with the page, so the panel reserves its column', async () => {
    await openDesktopCreate()

    const layout = screen
      .getByRole('heading', { name: 'Nowe zadanie' })
      .closest('[data-editor-open="true"]')
    expect(layout).not.toBeNull()
    // The routed page sits in the same flex row, like the editor of an existing task.
    expect(layout?.contains(screen.getByRole('heading', { level: 1, name: 'Dziś' }))).toBe(true)
  })
})

describe('saving a globally added task', () => {
  it('sends the exact create body and closes the editor', async () => {
    const requests = await openDesktopCreate()
    fireEvent.change(screen.getByRole<HTMLInputElement>('textbox', { name: 'Tytuł' }), {
      target: { value: NEW_TITLE },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Utwórz' }))

    await waitFor(() => {
      expect(findPost(requests)).toBeDefined()
    })
    const body = JSON.parse(String(findPost(requests)?.data)) as Record<string, unknown>
    expect(body).toEqual({
      title: NEW_TITLE,
      description: null,
      priority: 'NONE',
      listId: null,
      kanbanColumnId: null,
      tagIds: [],
      startDate: null,
      endDateExclusive: null,
      startAt: null,
      endAt: null,
      recurrence: null,
      reminders: [],
    })
    await waitFor(() => {
      expect(screen.queryByRole('textbox', { name: 'Tytuł' })).toBeNull()
    })
  })
})

describe('the unsaved create draft', () => {
  it('asks before it drops the draft and keeps it on cancel', async () => {
    await openDesktopCreate()
    const title = screen.getByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })
    fireEvent.change(title, { target: { value: 'Szkic' } })
    fireEvent.click(screen.getByRole('button', { name: 'Zamknij' }))

    const dialog = await screen.findByRole('dialog', { name: 'Odrzucić zmiany?' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Anuluj' }))
    expect(title.value).toBe('Szkic')

    fireEvent.click(screen.getByRole('button', { name: 'Zamknij' }))
    const again = await screen.findByRole('dialog', { name: 'Odrzucić zmiany?' })
    fireEvent.click(within(again).getByRole('button', { name: 'Odrzuć' }))
    await waitFor(() => {
      expect(screen.queryByRole('textbox', { name: 'Tytuł' })).toBeNull()
    })
  })
})

describe('a failed global create', () => {
  it('keeps the typed data when the create request fails', async () => {
    const base = tasksResponder()
    const responder: ApiResponder = (request) =>
      request.method === 'POST' ? internalFailure() : base(request)
    await openDesktopCreateWith(responder)
    const title = screen.getByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })
    fireEvent.change(title, { target: { value: NEW_TITLE } })
    fireEvent.click(screen.getByRole('button', { name: 'Utwórz' }))

    expect(await screen.findByText('Nie udało się zapisać. Spróbuj ponownie.')).toBeTruthy()
    expect(title.value).toBe(NEW_TITLE)
  })

  it('shows the save error when the list or tag is gone, without closing the form', async () => {
    const missing = {
      status: 404,
      data: {
        status: 404,
        code: 'task_list_not_found',
        detail: 'The task list does not exist.',
        params: {},
        errors: [],
      },
    }
    const base = tasksResponder()
    const responder: ApiResponder = (request) =>
      request.method === 'POST' ? missing : base(request)
    await openDesktopCreateWith(responder)
    const title = screen.getByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })
    fireEvent.change(title, { target: { value: NEW_TITLE } })
    fireEvent.click(screen.getByRole('button', { name: 'Utwórz' }))

    expect(await screen.findByText('Nie udało się zapisać. Spróbuj ponownie.')).toBeTruthy()
    expect(title.value).toBe(NEW_TITLE)
  })
})

describe('the global Add on the phone', () => {
  it('opens the quick-add sheet and its one entry opens the empty editor', async () => {
    viewport(PHONE_WIDTH)
    mockApi(tasksResponder())
    renderApp('/today')

    const footer = await screen.findByRole('contentinfo')
    fireEvent.click(within(footer).getByRole('button', { name: 'Dodaj' }))
    const sheet = await screen.findByRole('dialog', { name: 'Szybkie dodawanie' })
    fireEvent.click(within(sheet).getByRole('button', { name: /Zadanie/ }))

    expect(await screen.findByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })).toBeTruthy()
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Szybkie dodawanie' })).toBeNull()
    })
  })

  it('closes the sheet by dragging its grab handle, with no cancel button', async () => {
    viewport(PHONE_WIDTH)
    mockApi(tasksResponder())
    renderApp('/today')

    const footer = await screen.findByRole('contentinfo')
    fireEvent.click(within(footer).getByRole('button', { name: 'Dodaj' }))
    const sheet = await screen.findByRole('dialog', { name: 'Szybkie dodawanie' })
    expect(within(sheet).queryByRole('button', { name: 'Anuluj' })).toBeNull()

    const handle = within(sheet).getByTestId('quick-add-handle')
    fireEvent.pointerDown(handle, { pointerId: 1, clientY: 0 })
    fireEvent.pointerMove(document, { pointerId: 1, clientY: 120 })
    fireEvent.pointerUp(document, { pointerId: 1, clientY: 120 })

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Szybkie dodawanie' })).toBeNull()
    })
  })
})

// The drag zone is the whole header, so a finger that lands on the title
// instead of the small grip still closes the sheet.
describe('the quick-add sheet drag zone', () => {
  it('closes the sheet when the drag starts on the header title', async () => {
    viewport(PHONE_WIDTH)
    mockApi(tasksResponder())
    renderApp('/today')

    const footer = await screen.findByRole('contentinfo')
    fireEvent.click(within(footer).getByRole('button', { name: 'Dodaj' }))
    const sheet = await screen.findByRole('dialog', { name: 'Szybkie dodawanie' })
    const header = within(sheet).getByTestId('quick-add-handle')
    expect(header.textContent).toBe('Szybkie dodawanie')

    const title = within(sheet).getByText('Szybkie dodawanie')
    fireEvent.pointerDown(title, { pointerId: 2, clientY: 0 })
    fireEvent.pointerMove(document, { pointerId: 2, clientY: 120 })
    fireEvent.pointerUp(document, { pointerId: 2, clientY: 120 })

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Szybkie dodawanie' })).toBeNull()
    })
  })
})
