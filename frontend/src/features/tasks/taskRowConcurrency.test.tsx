import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ApiReply, ApiRequest } from '../../test/apiAdapter'
import { mockApi } from '../../test/apiAdapter'
import { TASKS_PATH, TASK_TODAY, TODAY_ID, tasksResponder } from '../../test/tasksApi'
import { internalFailure } from '../../test/taskListsApi'
import { renderApp } from '../../test/renderApp'
import { findTodayHeading, setUpTaskScreens } from '../../test/tasksScreen'

setUpTaskScreens()

const SECOND_TODAY_ID = '12121212-1212-4212-8212-121212121212'
const SECOND_TODAY = {
  ...TASK_TODAY,
  id: SECOND_TODAY_ID,
  title: 'Odpowiedzieć na maila',
}
const FIRST_COMPLETE = `${TASKS_PATH}/${TODAY_ID}/complete`
const SECOND_COMPLETE = `${TASKS_PATH}/${SECOND_TODAY_ID}/complete`
const TOGGLE_ERROR = 'Nie udało się zmienić zadania.'
const FIRST_MARK = 'Oznacz jako ukończone: Zamówić materiały'
const SECOND_MARK = 'Oznacz jako ukończone: Odpowiedzieć na maila'

function checkbox(name: string): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>('checkbox', { name })
}

function findCheckbox(name: string): Promise<HTMLInputElement> {
  return screen.findByRole<HTMLInputElement>('checkbox', { name })
}

function sent(requests: readonly ApiRequest[], method: string, url: string): boolean {
  return requests.some((request) => request.method === method && request.url === url)
}

interface PendingFirst {
  readonly requests: ApiRequest[]
  readonly release: (reply: ApiReply) => void
}

async function renderPendingFirst(): Promise<PendingFirst> {
  let release: (reply: ApiReply) => void = () => undefined
  const pending = new Promise<ApiReply>((resolve) => {
    release = resolve
  })
  let attempts = 0
  const base = tasksResponder({ tasks: [TASK_TODAY, SECOND_TODAY], occurrences: [] })
  const requests = mockApi((request) => {
    if (request.method === 'POST' && request.url === FIRST_COMPLETE) {
      attempts += 1
      if (attempts === 1) {
        return pending
      }
    }

    return base(request)
  })

  renderApp('/today')
  await findTodayHeading()

  return { requests, release }
}

describe('two rows clicked one after another', () => {
  it('blocks the second row until the first one settles, then saves it', async () => {
    const { requests, release } = await renderPendingFirst()

    fireEvent.click(await findCheckbox(FIRST_MARK))
    await waitFor(() => {
      expect(checkbox('Wznów: Zamówić materiały').checked).toBe(true)
    })
    expect(checkbox(SECOND_MARK).disabled).toBe(true)

    release(internalFailure())
    expect(await screen.findByText(TOGGLE_ERROR)).toBeTruthy()
    expect(sent(requests, 'POST', SECOND_COMPLETE)).toBe(false)
    await waitFor(() => {
      expect(checkbox(SECOND_MARK).disabled).toBe(false)
    })

    fireEvent.click(checkbox(SECOND_MARK))
    // The completed row leaves the open list once the server answers.
    await waitFor(() => {
      expect(screen.queryByText('Odpowiedzieć na maila')).toBeNull()
    })
    expect(sent(requests, 'POST', SECOND_COMPLETE)).toBe(true)
    expect(screen.getByText(TOGGLE_ERROR)).toBeTruthy()
  })
})

describe('a retried row toggle', () => {
  it('clears the alert after the failed row is retried successfully', async () => {
    let attempts = 0
    const base = tasksResponder()

    mockApi((request) => {
      if (request.method === 'POST' && request.url === FIRST_COMPLETE) {
        attempts += 1
        if (attempts === 1) {
          return internalFailure()
        }
      }

      return base(request)
    })
    renderApp('/today')
    await findTodayHeading()

    fireEvent.click(await findCheckbox(FIRST_MARK))
    expect(await screen.findByText(TOGGLE_ERROR)).toBeTruthy()
    const retry = screen.getByRole('button', { name: 'Ponów' })

    await waitFor(() => {
      expect(retry.hasAttribute('disabled')).toBe(false)
    })

    fireEvent.click(retry)
    await waitFor(() => {
      expect(screen.queryByText(TOGGLE_ERROR)).toBeNull()
    })
    // The real list of open tasks no longer returns a completed row after the
    // successful retry, so the row leaves Today instead of staying checked.
    await waitFor(() => {
      expect(screen.queryByText('Zamówić materiały')).toBeNull()
    })
  })
})
