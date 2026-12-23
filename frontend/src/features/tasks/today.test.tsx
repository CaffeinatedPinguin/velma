import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { ApiReply, ApiRequest } from '../../test/apiAdapter'
import { apiKey, mockApi } from '../../test/apiAdapter'
import { internalFailure } from '../../test/taskListsApi'
import {
  DEFAULT_DATASET,
  OVERDUE_ID,
  TASK_OVERDUE,
  TASKS_PATH,
  TODAY,
  tasksResponder,
} from '../../test/tasksApi'
import { AFTER_MIDNIGHT, BEFORE_MIDNIGHT } from '../../test/tasksMidnight'
import {
  findTodayHeading,
  renderTaskRoute,
  renderTaskScreen,
  setUpTaskScreens,
} from '../../test/tasksScreen'
import { listTasks } from './api/tasks.api'

setUpTaskScreens()

const SAME_DAY_OVERDUE_ID = '99999999-9999-4999-8999-999999999999'
const SAME_DAY_OVERDUE = {
  ...TASK_OVERDUE,
  id: SAME_DAY_OVERDUE_ID,
  title: 'Zadanie po godzinie',
  startAt: `${TODAY}T09:00`,
  dueDay: TODAY,
  createdAt: '2026-12-01T08:00:00Z',
}

const SECOND_OVERDUE_ID = '88888888-8888-4888-8888-888888888888'
const SECOND_OVERDUE = {
  ...TASK_OVERDUE,
  id: SECOND_OVERDUE_ID,
  title: 'Zaległe sprawozdanie',
  startAt: '2026-12-04T10:00',
  dueDay: '2026-12-04',
  createdAt: '2026-12-01T08:00:00Z',
}

const REMINDER_TASK_ID = '77777777-7777-4777-8777-777777777777'
const REMINDER_TASK = {
  ...TASK_OVERDUE,
  id: REMINDER_TASK_ID,
  title: 'Wysłać ofertę',
  reminders: [15],
}

function addTitle(): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>('textbox', { name: 'Tytuł nowego zadania' })
}

function submitQuickAdd(title: string): void {
  const input = addTitle()

  fireEvent.change(input, { target: { value: title } })
  const form = input.closest('form')

  if (form === null) {
    throw new Error('The quick add field is not in a form')
  }

  fireEvent.submit(form)
}

function taskListRequests(requests: readonly ApiRequest[]): number {
  return requests.filter((request) => request.method === 'GET' && request.url === TASKS_PATH).length
}

function putWrites(requests: readonly ApiRequest[], id: string): number {
  return requests.filter(
    (request) => request.method === 'PUT' && request.url === `${TASKS_PATH}/${id}`,
  ).length
}

async function renderPartialMove(): Promise<ApiRequest[]> {
  let failedOnce = false
  const base = tasksResponder({ tasks: [TASK_OVERDUE, SECOND_OVERDUE], occurrences: [] })
  const requests = mockApi((request) => {
    if (
      request.method === 'PUT' &&
      request.url === `${TASKS_PATH}/${SECOND_OVERDUE_ID}` &&
      !failedOnce
    ) {
      failedOnce = true

      return { status: 400, data: { code: 'task_title_invalid' } }
    }

    return base(request)
  })

  renderTaskRoute('/today')
  await findTodayHeading()

  return requests
}

async function postedBody(requests: readonly ApiRequest[]): Promise<Record<string, unknown>> {
  await waitFor(() => {
    expect(requests.some((request) => request.method === 'POST')).toBe(true)
  })
  const post = requests.find((request) => request.method === 'POST')

  return JSON.parse(post?.data as string) as Record<string, unknown>
}

describe('the quick add of Today', () => {
  it('creates a whole-day task for today, clears the field, refreshes and shows it', async () => {
    const requests = renderTaskScreen('/today')

    await findTodayHeading()

    const before = taskListRequests(requests)

    submitQuickAdd('Kupić mleko')

    expect(await postedBody(requests)).toEqual({ title: 'Kupić mleko', startDate: TODAY })
    await waitFor(() => {
      expect(addTitle().value).toBe('')
    })
    await waitFor(() => {
      expect(taskListRequests(requests)).toBeGreaterThan(before)
    })
    const group = await screen.findByRole('region', { name: 'Dziś' })

    expect(within(group).getByText('Kupić mleko')).toBeTruthy()
  })

  it('takes today from the profile zone, not from the browser date', async () => {
    vi.setSystemTime(new Date('2026-12-07T23:30:00Z'))
    const requests = renderTaskScreen('/today')

    await findTodayHeading()

    submitQuickAdd('Po północy')

    expect(await postedBody(requests)).toEqual({ title: 'Po północy', startDate: '2026-12-08' })
  })
})

describe('the quick add while a request is in flight', () => {
  it('does not clear a title typed while the previous add is in flight', async () => {
    let release: (reply: ApiReply) => void = () => undefined
    const pending = new Promise<ApiReply>((resolve) => {
      release = resolve
    })
    let posted = false
    const base = tasksResponder()

    mockApi((request) => {
      if (request.method === 'POST' && request.url === TASKS_PATH && !posted) {
        posted = true

        return pending
      }

      return base(request)
    })
    renderTaskRoute('/today')
    await findTodayHeading()

    submitQuickAdd('A')
    await waitFor(() => {
      expect(posted).toBe(true)
    })
    fireEvent.change(addTitle(), { target: { value: 'B' } })
    release({ status: 201, data: {} })

    await waitFor(() => {
      expect(addTitle().value).toBe('B')
    })
  })
})

describe('the overdue group of Today', () => {
  it('moves the whole group to today and keeps the rest of the task', async () => {
    const requests = renderTaskScreen('/today')

    await findTodayHeading()

    const group = await screen.findByRole('region', { name: 'Przeterminowane' })

    expect(within(group).getByText('Wysłać fakturę')).toBeTruthy()
    fireEvent.click(within(group).getByRole('button', { name: 'Przełóż na dziś' }))

    await waitFor(() => {
      expect(putWrites(requests, OVERDUE_ID)).toBe(1)
    })
    const put = requests.find((request) => request.method === 'PUT')
    const body = JSON.parse(put?.data as string) as Record<string, unknown>

    expect(body).toMatchObject({
      title: 'Wysłać fakturę',
      priority: 'HIGH',
      startDate: null,
      startAt: '2026-12-07T17:00',
    })
  })

  it('keeps the reminders of the task after the move', async () => {
    const requests = renderTaskScreen(
      '/today',
      tasksResponder({ tasks: [REMINDER_TASK], occurrences: [] }),
    )

    await findTodayHeading()

    const group = await screen.findByRole('region', { name: 'Przeterminowane' })

    fireEvent.click(within(group).getByRole('button', { name: 'Przełóż na dziś' }))
    await waitFor(() => {
      expect(putWrites(requests, REMINDER_TASK_ID)).toBe(1)
    })

    const moved = (await listTasks()).find((task) => task.id === REMINDER_TASK_ID)

    expect(moved?.reminders).toEqual([15])
  })
})

describe('the disjoint groups of Today', () => {
  it('counts a task once and moves only rows whose date changes', async () => {
    const requests = renderTaskScreen(
      '/today',
      tasksResponder({
        tasks: [...DEFAULT_DATASET.tasks, SAME_DAY_OVERDUE],
        occurrences: DEFAULT_DATASET.occurrences,
      }),
    )

    await findTodayHeading()

    const overdueGroup = await screen.findByRole('region', { name: 'Przeterminowane' })

    expect(within(overdueGroup).getByText('Zadanie po godzinie')).toBeTruthy()
    const todayGroup = await screen.findByRole('region', { name: 'Dziś' })

    expect(within(todayGroup).queryByText('Zadanie po godzinie')).toBeNull()
    expect(within(todayGroup).getByText('Zamówić materiały')).toBeTruthy()
    expect(screen.getByText(/4 zadania/)).toBeTruthy()

    fireEvent.click(within(overdueGroup).getByRole('button', { name: 'Przełóż na dziś' }))
    await waitFor(() => {
      expect(putWrites(requests, OVERDUE_ID)).toBe(1)
    })
    expect(putWrites(requests, SAME_DAY_OVERDUE_ID)).toBe(0)
  })
})

describe('a task day on Today', () => {
  it('uses the due day of the profile zone, not the wall clock of the task zone', async () => {
    renderTaskScreen(
      '/today',
      tasksResponder({ tasks: [AFTER_MIDNIGHT, BEFORE_MIDNIGHT], occurrences: [] }),
    )
    await findTodayHeading()

    const group = await screen.findByRole('region', { name: 'Dziś' })

    expect(within(group).getByText('Po północy u zadania')).toBeTruthy()
    expect(within(group).queryByText('Przed północą u zadania')).toBeNull()
  })
})

describe('a partial move of the overdue group', () => {
  it('waits for every write, refreshes and retries only the failed row', async () => {
    const requests = await renderPartialMove()
    const before = taskListRequests(requests)

    const group = await screen.findByRole('region', { name: 'Przeterminowane' })

    fireEvent.click(within(group).getByRole('button', { name: 'Przełóż na dziś' }))
    await waitFor(() => {
      expect(screen.getByText('Nie udało się przełożyć zadań.')).toBeTruthy()
    })
    expect(putWrites(requests, OVERDUE_ID)).toBe(1)
    expect(putWrites(requests, SECOND_OVERDUE_ID)).toBe(1)
    await waitFor(() => {
      expect(taskListRequests(requests)).toBeGreaterThan(before)
    })
    const retry = screen.getByRole('button', { name: 'Ponów' })

    await waitFor(() => {
      expect(retry.hasAttribute('disabled')).toBe(false)
    })

    fireEvent.click(retry)
    await waitFor(() => {
      expect(putWrites(requests, SECOND_OVERDUE_ID)).toBe(2)
    })
    expect(putWrites(requests, OVERDUE_ID)).toBe(1)
    await waitFor(() => {
      expect(screen.queryByText('Nie udało się przełożyć zadań.')).toBeNull()
    })
  })
})

describe('the Today states', () => {
  it('shows the empty card when nothing is due', async () => {
    mockApi(tasksResponder({ tasks: [], occurrences: [] }))
    renderTaskRoute('/today')

    expect(await screen.findByText('Nic na dziś')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Ukończone dziś' })).toBeNull()
  })

  it('shows the load error with a retry', async () => {
    mockApi(
      tasksResponder(DEFAULT_DATASET, {
        [apiKey('GET', TASKS_PATH)]: internalFailure(),
      }),
    )
    renderTaskRoute('/today')

    expect(await screen.findByText('Nie udało się wczytać zadań.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Spróbuj ponownie' })).toBeTruthy()
  })
})
