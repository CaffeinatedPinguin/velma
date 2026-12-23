import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../../test/apiAdapter'
import { internalFailure } from '../../test/taskListsApi'
import {
  OCCURRENCE_TODAY,
  OCCURRENCE_TOMORROW,
  RECURRING_ID,
  TASK_RECURRING,
  TASKS_PATH,
  TODAY,
  TOMORROW,
  tasksResponder,
} from '../../test/tasksApi'
import { renderApp } from '../../test/renderApp'
import { setUpTaskScreens } from '../../test/tasksScreen'

setUpTaskScreens()

function occurrencePath(date: string): string {
  return `${TASKS_PATH}/${RECURRING_ID}/occurrences/${date}/status`
}

function methodRequests(requests: ReturnType<typeof mockApi>, date: string) {
  return requests.filter((request) => request.url === occurrencePath(date))
}

function hasMethod(requests: ReturnType<typeof mockApi>, date: string, method: string) {
  return methodRequests(requests, date).some((request) => request.method === method)
}

function methodCount(requests: ReturnType<typeof mockApi>, date: string, method: string) {
  return methodRequests(requests, date).filter((request) => request.method === method).length
}

async function openOccurrenceMenu(): Promise<void> {
  fireEvent.click(await screen.findByRole('button', { name: 'Akcje zadania „Kopia zapasowa”' }))
}

describe('skipping a Today occurrence', () => {
  it('sets SKIPPED from the row menu and clears it with Cofnij', async () => {
    const requests = mockApi(
      tasksResponder({ tasks: [TASK_RECURRING], occurrences: [OCCURRENCE_TODAY] }),
    )

    renderApp('/today')
    await screen.findByRole('heading', { level: 1, name: 'Dziś' })

    await openOccurrenceMenu()
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Pomiń' }))
    await waitFor(() => {
      expect(hasMethod(requests, TODAY, 'PUT')).toBe(true)
    })
    const put = methodRequests(requests, TODAY).find((request) => request.method === 'PUT')

    expect(JSON.parse(put?.data as string)).toEqual({ status: 'SKIPPED' })
    expect(await screen.findByText('Pominięte')).toBeTruthy()

    await openOccurrenceMenu()
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Cofnij' }))
    await waitFor(() => {
      expect(hasMethod(requests, TODAY, 'DELETE')).toBe(true)
    })
  })
})

describe('a failed skip', () => {
  it('keeps the row and retries the failed skip', async () => {
    let fail = true
    const base = tasksResponder({ tasks: [TASK_RECURRING], occurrences: [OCCURRENCE_TODAY] })
    const requests = mockApi((request) => {
      if (request.method === 'PUT' && request.url === occurrencePath(TODAY)) {
        if (fail) {
          fail = false

          return internalFailure()
        }
      }

      return base(request)
    })

    renderApp('/today')
    await screen.findByRole('heading', { level: 1, name: 'Dziś' })

    await openOccurrenceMenu()
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Pomiń' }))
    expect(await screen.findByText('Nie udało się zmienić zadania.')).toBeTruthy()
    expect(screen.queryByText('Pominięte')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Ponów' }))

    await waitFor(() => {
      expect(methodCount(requests, TODAY, 'PUT')).toBe(2)
    })
    expect(await screen.findByText('Pominięte')).toBeTruthy()
  })
})

describe('skipping an Upcoming occurrence', () => {
  it('offers Pomiń and Cofnij on the day', async () => {
    const requests = mockApi(
      tasksResponder({ tasks: [TASK_RECURRING], occurrences: [OCCURRENCE_TOMORROW] }),
    )

    renderApp('/upcoming')
    await openOccurrenceMenu()
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Pomiń' }))

    await waitFor(() => {
      expect(hasMethod(requests, TOMORROW, 'PUT')).toBe(true)
    })
    const day = await screen.findByRole('region', { name: 'Wtorek, 8 grudnia' })

    expect(await within(day).findByText('Pominięte')).toBeTruthy()
  })
})
