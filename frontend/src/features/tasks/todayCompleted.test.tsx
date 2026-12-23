import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ApiRequest } from '../../test/apiAdapter'
import { internalFailure } from '../../test/taskListsApi'
import {
  DEFAULT_DATASET,
  FROZEN_NOW,
  TASK_OVERDUE,
  TASKS_PATH,
  tasksResponder,
} from '../../test/tasksApi'
import { findTodayHeading, renderTaskScreen, setUpTaskScreens } from '../../test/tasksScreen'

setUpTaskScreens()

const COMPLETED_TODAY_ID = '66666666-6666-4666-8666-666666666666'
const COMPLETED_TODAY = {
  ...TASK_OVERDUE,
  id: COMPLETED_TODAY_ID,
  title: 'Oddać raport',
  startAt: null,
  dueDay: null,
  createdAt: '2026-12-01T08:00:00Z',
  completedAt: FROZEN_NOW,
  overdue: false,
}

function reopenWrites(requests: readonly ApiRequest[]): number {
  return requests.filter(
    (request) =>
      request.method === 'POST' &&
      request.url === TASKS_PATH + '/' + COMPLETED_TODAY_ID + '/reopen',
  ).length
}

function renderWithCompletedQueryFailure(size: number) {
  let shouldFail = true
  const responder = tasksResponder({
    tasks: [...DEFAULT_DATASET.tasks, COMPLETED_TODAY],
    occurrences: DEFAULT_DATASET.occurrences,
  })

  return renderTaskScreen('/today', (request) => {
    const params = request.params as { readonly completedFrom?: string; readonly size?: number }

    if (
      shouldFail &&
      request.method === 'GET' &&
      request.url === TASKS_PATH &&
      params.completedFrom !== undefined &&
      params.size === size
    ) {
      shouldFail = false

      return internalFailure()
    }

    return responder(request)
  })
}

function completedQueryCount(requests: readonly ApiRequest[], size: number): number {
  return requests.filter((request) => {
    const params = request.params as { readonly completedFrom?: string; readonly size?: number }

    return (
      request.method === 'GET' &&
      request.url === TASKS_PATH &&
      params.completedFrom !== undefined &&
      params.size === size
    )
  }).length
}

describe('the completed today section of Today', () => {
  it('counts the completions, stays collapsed and reopens a task after expanding', async () => {
    const requests = renderTaskScreen(
      '/today',
      tasksResponder({
        tasks: [...DEFAULT_DATASET.tasks, COMPLETED_TODAY],
        occurrences: DEFAULT_DATASET.occurrences,
      }),
    )

    await findTodayHeading()

    const section = await screen.findByRole('region', { name: 'Ukończone dziś' })

    expect(within(section).getByText(/1 zadanie/)).toBeTruthy()
    expect(within(section).queryByText('Oddać raport')).toBeNull()

    fireEvent.click(within(section).getByRole('button', { name: /Ukończone dziś/ }))
    expect(await within(section).findByText('Oddać raport')).toBeTruthy()

    fireEvent.click(within(section).getByRole('checkbox', { name: /Oddać raport/ }))
    await waitFor(() => {
      expect(reopenWrites(requests)).toBe(1)
    })
    await waitFor(() => {
      expect(screen.queryByRole('region', { name: 'Ukończone dziś' })).toBeNull()
    })
  })
})

describe('the completed today count query error', () => {
  it('shows an error and retries the count query', async () => {
    const requests = renderWithCompletedQueryFailure(1)

    expect(await screen.findByText('Nie udało się wczytać zadań.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }))
    const section = await screen.findByRole('region', { name: 'Ukończone dziś' })

    expect(within(section).getByText(/1 zadanie/)).toBeTruthy()
    expect(completedQueryCount(requests, 1)).toBe(2)
  })
})

describe('the completed today rows query error', () => {
  it('shows an error and retries the rows query', async () => {
    const requests = renderWithCompletedQueryFailure(100)
    const section = await screen.findByRole('region', { name: 'Ukończone dziś' })

    fireEvent.click(within(section).getByRole('button', { name: /Ukończone dziś/ }))
    expect(await within(section).findByText('Nie udało się wczytać zadań.')).toBeTruthy()
    fireEvent.click(within(section).getByRole('button', { name: 'Spróbuj ponownie' }))
    expect(await within(section).findByText('Oddać raport')).toBeTruthy()
    expect(completedQueryCount(requests, 100)).toBe(2)
  })
})
