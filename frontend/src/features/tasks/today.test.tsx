import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { ApiRequest } from '../../test/apiAdapter'
import { apiKey, mockApi } from '../../test/apiAdapter'
import { internalFailure } from '../../test/taskListsApi'
import { DEFAULT_DATASET, OVERDUE_ID, TASKS_PATH, TODAY, tasksResponder } from '../../test/tasksApi'
import {
  findTodayHeading,
  renderTaskRoute,
  renderTaskScreen,
  setUpTaskScreens,
} from '../../test/tasksScreen'

setUpTaskScreens()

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

async function postedBody(requests: readonly ApiRequest[]): Promise<Record<string, unknown>> {
  await waitFor(() => {
    expect(requests.some((request) => request.method === 'POST')).toBe(true)
  })
  const post = requests.find((request) => request.method === 'POST')
  return JSON.parse(post?.data as string) as Record<string, unknown>
}

describe('the quick add of Today', () => {
  it('creates a whole-day task for today, clears the field and refreshes', async () => {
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
  })

  it('takes today from the profile zone, not from the browser date', async () => {
    vi.setSystemTime(new Date('2026-12-07T23:30:00Z'))
    const requests = renderTaskScreen('/today')
    await findTodayHeading()

    submitQuickAdd('Po północy')

    expect(await postedBody(requests)).toEqual({ title: 'Po północy', startDate: '2026-12-08' })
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
      expect(
        requests.some(
          (request) => request.method === 'PUT' && request.url === `${TASKS_PATH}/${OVERDUE_ID}`,
        ),
      ).toBe(true)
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
})

describe('the Today states', () => {
  it('shows the empty card when nothing is due', async () => {
    mockApi(tasksResponder({ tasks: [], occurrences: [] }))
    renderTaskRoute('/today')

    expect(await screen.findByText('Nic na dziś')).toBeTruthy()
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
