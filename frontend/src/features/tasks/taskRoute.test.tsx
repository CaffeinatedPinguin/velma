import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { startEditing } from '../../test/startEditing'
import { apiKey, mockApi } from '../../test/apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from '../../test/apiAdapter'
import { ME_PATH, PERSON, internalFailure } from '../../test/taskListsApi'
import { renderApp } from '../../test/renderApp'
import { PHONE_WIDTH, viewport } from '../../test/viewport'
import { TASK_TODAY, TASKS_PATH, TODAY_ID, tasksResponder } from '../../test/tasksApi'
import { setUpTaskScreens } from '../../test/tasksScreen'

const TASK_PATH = `${TASKS_PATH}/${TODAY_ID}`
const LOGIN_OPTIONS_PATH = ['', 'api', 'v1', 'auth', 'options'].join('/')
const LOGIN_PATH = ['', 'api', 'v1', 'auth', 'login'].join('/')

setUpTaskScreens()

const NOT_FOUND: ApiReply = {
  status: 404,
  data: { status: 404, code: 'task_not_found', detail: '', params: {}, errors: [] },
}

async function editorTitle(): Promise<HTMLInputElement> {
  await startEditing()

  return screen.findByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })
}

function taskRead(reply: ApiReply | Promise<ApiReply> = { status: 200, data: TASK_TODAY }) {
  const base = tasksResponder()

  return (request: ApiRequest): ApiReply | Promise<ApiReply> =>
    request.method === 'GET' && request.url === TASK_PATH ? reply : base(request)
}

describe('the addressed task route', () => {
  it('opens the task in the Today inspector on the desktop', async () => {
    mockApi(taskRead())
    renderApp(`/tasks/${TODAY_ID}`)

    expect(await screen.findByRole('heading', { level: 1, name: 'Dziś' })).toBeTruthy()
    expect((await editorTitle()).value).toBe(TASK_TODAY.title)
    expect(screen.getByRole('heading', { name: 'Edycja zadania' })).toBeTruthy()
  })

  it('opens the editor as the phone page', async () => {
    viewport(PHONE_WIDTH)
    mockApi(taskRead())
    renderApp(`/tasks/${TODAY_ID}`)

    expect((await editorTitle()).value).toBe(TASK_TODAY.title)
    const phoneTitle = screen.getByText('Edytuj zadanie')

    expect(phoneTitle.closest('[data-editor-open="true"]')).not.toBeNull()
  })
})

describe('a task the route cannot show', () => {
  it('shows the not-found notice with a way back to Today', async () => {
    mockApi(taskRead(NOT_FOUND))
    const app = renderApp(`/tasks/${TODAY_ID}`)

    expect(await screen.findByText('Nie znaleziono zadania.')).toBeTruthy()
    expect(screen.queryByText(/API request failed/)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Przejdź do „Dziś”' }))
    await waitFor(() => {
      expect(app.router.state.location.pathname).toBe('/today')
    })
  })

  it('treats a malformed id as not found without calling the API', async () => {
    const requests = mockApi(taskRead())

    renderApp('/tasks/not-a-task')

    expect(await screen.findByText('Nie znaleziono zadania.')).toBeTruthy()
    expect(requests.some((request) => request.url.includes('not-a-task'))).toBe(false)
  })
})

describe('a failed task read', () => {
  it('shows a retry for any other failure and opens the task after it succeeds', async () => {
    let attempts = 0
    const base = taskRead()

    mockApi((request) => {
      if (request.method === 'GET' && request.url === TASK_PATH) {
        attempts += 1
        if (attempts === 1) {
          return internalFailure()
        }
      }

      return base(request)
    })
    renderApp(`/tasks/${TODAY_ID}`)

    expect(await screen.findByText('Nie udało się wczytać zadania.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Ponów' }))

    expect((await editorTitle()).value).toBe(TASK_TODAY.title)
    expect(attempts).toBe(2)
  })
})

describe('an unauthenticated visit to the addressed task', () => {
  it('returns to the same task after signing in', async () => {
    let signedIn = false
    const base = taskRead()
    const responder: ApiResponder = (request) => {
      const key = apiKey(request.method, request.url)

      if (key === apiKey('GET', ME_PATH)) {
        return signedIn ? { status: 200, data: PERSON } : { status: 401, data: { status: 401 } }
      }

      if (key === apiKey('GET', LOGIN_OPTIONS_PATH)) {
        return { status: 200, data: { local: true, oidc: false } }
      }

      if (key === apiKey('POST', LOGIN_PATH)) {
        signedIn = true

        return { status: 204 }
      }

      return base(request)
    }

    mockApi(responder)
    const app = renderApp(`/tasks/${TODAY_ID}`)

    await waitFor(() => {
      expect(app.router.state.location.pathname).toBe('/login')
    })
    expect(app.router.state.location.search).toEqual({
      redirectTo: `/tasks/${TODAY_ID}`,
      expired: '1',
    })

    fireEvent.change(await screen.findByLabelText('Login'), { target: { value: 'anna' } })
    fireEvent.change(screen.getByLabelText('Hasło'), { target: { value: 'tajne-haslo' } })
    fireEvent.click(screen.getByRole('button', { name: 'Zaloguj' }))

    await waitFor(() => {
      expect(app.router.state.location.pathname).toBe(`/tasks/${TODAY_ID}`)
    })
    expect((await editorTitle()).value).toBe(TASK_TODAY.title)
  })
})
