import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../../app/i18n'
import type {
  SearchResponse,
  SearchTaskListResponse,
  SearchTaskResponse,
} from '../../shared/api/generated/types'
import { Language } from '../../shared/i18n/language'
import { mockApi, restoreApi } from '../../test/apiAdapter'
import type { ApiRequest, ApiResponder } from '../../test/apiAdapter'
import { NOTE_WORK } from '../../test/notesApi'
import { renderApp } from '../../test/renderApp'
import { SEARCH_PATH } from '../../test/searchApi'
import { TAG_HOME } from '../../test/tagsApi'
import {
  CATALOG,
  LIST_ARCHIVED,
  LIST_HOME,
  LIST_WORK,
  TASK_LISTS_PATH,
  taskListPage,
} from '../../test/taskListsApi'
import {
  DEFAULT_DATASET,
  TASK_TODAY,
  TASKS_PATH,
  tasksResponder,
  TODAY_ID,
} from '../../test/tasksApi'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../test/viewport'

const FOUND_TASK: SearchTaskResponse = {
  id: TODAY_ID,
  title: 'Faktura dla klienta',
  archived: false,
  overdue: false,
  tagIds: [],
  listId: LIST_WORK.id,
  createdAt: '2026-12-01T10:00:00Z',
}
const OVERDUE_TASK: SearchTaskResponse = {
  ...FOUND_TASK,
  id: '10101010-1010-4010-8010-101010101010',
  title: 'Zaległa faktura',
  listId: null,
  dueDay: '2020-01-02',
  overdue: true,
}
const ARCHIVED_TASK: SearchTaskResponse = {
  ...FOUND_TASK,
  id: '20202020-2020-4020-8020-202020202020',
  title: 'Stara faktura',
  archived: true,
  listId: LIST_ARCHIVED.id,
}
const FOUND_LISTS: SearchTaskListResponse[] = [LIST_HOME, LIST_ARCHIVED]
const EVERYTHING: SearchResponse = {
  notes: [NOTE_WORK],
  tags: [TAG_HOME],
  taskLists: FOUND_LISTS,
  tasks: [FOUND_TASK, OVERDUE_TASK, ARCHIVED_TASK],
}

/** Answers like the server: a task list narrows only the tasks. */
function responder(data: SearchResponse = EVERYTHING): ApiResponder {
  const base = tasksResponder(DEFAULT_DATASET)

  return (request) => {
    if (request.method === 'GET' && request.url === `${TASKS_PATH}/${TODAY_ID}`) {
      return { status: 200, data: TASK_TODAY }
    }

    if (request.method === 'GET' && request.url === TASK_LISTS_PATH) {
      const { archived } = paramsOf(request)

      return {
        status: 200,
        data: taskListPage(archived === true ? CATALOG.archived : CATALOG.active),
      }
    }

    if (request.url !== SEARCH_PATH) {
      return base(request)
    }

    const { taskListId } = paramsOf(request)
    const tasks = data.tasks.filter(
      (task) => taskListId === undefined || task.listId === taskListId,
    )

    return { status: 200, data: { ...data, tasks } }
  }
}

function paramsOf(request: ApiRequest | undefined): Record<string, unknown> {
  return (request?.params ?? {}) as Record<string, unknown>
}

function lastSearch(requests: readonly ApiRequest[]): Record<string, unknown> {
  return paramsOf(requests.filter((request) => request.url === SEARCH_PATH).at(-1))
}

function sectionNames(): (string | null)[] {
  const results = screen.getByRole('region', { name: 'Wyniki wyszukiwania' })

  return within(results)
    .queryAllByRole('heading', { level: 2 })
    .map((heading) => heading.textContent)
}

function rowOf(title: string): HTMLElement {
  const row = screen.getByRole('button', { name: title }).closest('li')

  if (row === null) {
    throw new Error(`no row for ${title}`)
  }

  return row
}

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
  viewport(DESKTOP_WIDTH)
})

describe('a search in the tasks module', () => {
  it('starts from a task screen and shows tasks, lists and tags without notes', async () => {
    const requests = mockApi(responder())
    const { router } = renderApp('/upcoming')

    fireEvent.change(await screen.findByRole('searchbox'), { target: { value: 'faktura' } })

    await screen.findByRole('button', { name: FOUND_TASK.title })
    expect(sectionNames()).toEqual(['Zadania', 'Listy', 'Tagi'])
    expect(router.state.location.search).toEqual({ q: 'faktura', module: 'tasks' })
    expect(lastSearch(requests)).toEqual({ q: 'faktura' })
    expect(screen.getByRole('status').textContent).toBe('Zadania: 3, listy: 2, tagi: 1')
  })

  it('names the list, the day, and an archived or overdue task', async () => {
    mockApi(responder())
    renderApp('/search?q=faktura&module=tasks')
    await screen.findByRole('button', { name: FOUND_TASK.title })

    await waitFor(() => {
      expect(rowOf(FOUND_TASK.title).textContent).toContain(LIST_WORK.name)
      expect(rowOf(ARCHIVED_TASK.title).textContent).toContain(LIST_ARCHIVED.name)
    })
    expect(rowOf(ARCHIVED_TASK.title).textContent).toContain('Zarchiwizowane')
    expect(rowOf(OVERDUE_TASK.title).textContent).toContain('Skrzynka')
    expect(rowOf(OVERDUE_TASK.title).textContent).toContain('2 sty')
    expect(rowOf(OVERDUE_TASK.title).dataset.overdue).toBe('true')
    expect(within(rowOf(FOUND_TASK.title)).queryByRole('checkbox')).toBeNull()
  })
})

describe('the scope of one task list', () => {
  it('starts from the list page and shows only its tasks', async () => {
    const requests = mockApi(responder())
    const { router } = renderApp(`/lists/${LIST_WORK.id}`)

    fireEvent.change(await screen.findByRole('searchbox'), { target: { value: 'faktura' } })

    await screen.findByRole('button', { name: FOUND_TASK.title })
    expect(sectionNames()).toEqual(['Zadania'])
    expect(screen.queryByRole('button', { name: OVERDUE_TASK.title })).toBeNull()
    expect(router.state.location.search).toEqual({ q: 'faktura', taskListId: LIST_WORK.id })
    expect(lastSearch(requests)).toEqual({ q: 'faktura', taskListId: LIST_WORK.id })
  })

  it('replaces the results after a scope change and restores them on Back', async () => {
    const homeTask = { ...FOUND_TASK, id: OVERDUE_TASK.id, title: 'Rachunek', listId: LIST_HOME.id }

    mockApi(responder({ ...EVERYTHING, tasks: [FOUND_TASK, homeTask] }))
    const { router } = renderApp(`/search?q=a&taskListId=${LIST_WORK.id}`)

    await screen.findByRole('button', { name: FOUND_TASK.title })

    const scopes = screen.getByRole('group', { name: 'Zakres wyszukiwania' })

    expect(within(scopes).queryByRole('button', { name: 'Skrzynka' })).toBeNull()
    fireEvent.click(await within(scopes).findByRole('button', { name: LIST_HOME.name }))
    await screen.findByRole('button', { name: homeTask.title })
    expect(screen.queryByRole('button', { name: FOUND_TASK.title })).toBeNull()

    act(() => {
      router.history.back()
    })
    await screen.findByRole('button', { name: FOUND_TASK.title })
    expect(screen.queryByRole('button', { name: homeTask.title })).toBeNull()
  })

  it('reports no results when only other sections match', async () => {
    mockApi(responder({ ...EVERYTHING, tasks: [] }))
    renderApp(`/search?q=dom&taskListId=${LIST_WORK.id}`)

    expect(await screen.findByText('Nic nie znaleziono dla „dom”.')).toBeTruthy()
  })
})

describe('opening a result', () => {
  it('opens the task at its own address as a preview', async () => {
    mockApi(responder())
    const { router } = renderApp('/search?q=faktura&module=tasks')

    fireEvent.click(await screen.findByRole('button', { name: FOUND_TASK.title }))

    expect(await screen.findByRole('region', { name: 'Zadanie' })).toBeTruthy()
    expect(router.state.location.pathname).toBe(`/tasks/${TODAY_ID}`)
  })

  it('links a list to its page and marks an archived one', async () => {
    mockApi(responder())
    renderApp('/search?q=faktura&module=tasks')
    const lists = await screen.findByRole('region', { name: 'Listy' })

    const home = within(lists).getByRole('link', { name: LIST_HOME.name })

    expect(home.getAttribute('href')).toBe(`/lists/${LIST_HOME.id}`)
    expect(within(lists).getByRole('link', { name: /Stare.*Zarchiwizowana/ })).toBeTruthy()
  })
})

describe('a search in the notes module', () => {
  it('drops the task sections of the shared answer', async () => {
    mockApi(responder())
    renderApp('/search?q=plan')

    await screen.findByRole('link', { name: /Plan na kwartał/ })
    expect(sectionNames()).toEqual(['Notatki', 'Tagi'])
  })
})

describe('the phone task search', () => {
  it('opens from Today, prompts for tasks and closes back to Today', async () => {
    viewport(PHONE_WIDTH)
    mockApi(responder())
    const { router } = renderApp('/today')

    const open = await screen.findByRole('link', {
      name: 'Otwórz wyszukiwanie zadań, list i tagów',
    })

    fireEvent.click(open)
    expect(await screen.findByText('Wpisz frazę, aby wyszukać zadania, listy i tagi.')).toBeTruthy()
    expect(router.state.location.search).toEqual({ module: 'tasks' })

    fireEvent.click(screen.getByRole('button', { name: 'Zamknij wyszukiwanie' }))
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/today')
    })
  })

  it('keeps the list of the page it was opened from', async () => {
    viewport(PHONE_WIDTH)
    mockApi(responder())
    const { router } = renderApp(`/lists/${LIST_WORK.id}`)

    fireEvent.click(
      await screen.findByRole('link', { name: 'Otwórz wyszukiwanie zadań, list i tagów' }),
    )
    await waitFor(() => {
      expect(router.state.location.search).toEqual({ taskListId: LIST_WORK.id })
    })
  })
})
