import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../../test/apiAdapter'
import type { ApiReply } from '../../test/apiAdapter'
import {
  DEFAULT_DATASET,
  OCCURRENCE_TODAY,
  OCCURRENCES_PATH,
  TASKS_PATH,
  TODAY,
  TODAY_ID,
  RECURRING_ID,
  tasksResponder,
} from '../../test/tasksApi'
import { internalFailure } from '../../test/taskListsApi'
import { renderApp } from '../../test/renderApp'
import { findTodayHeading, setUpTaskScreens } from '../../test/tasksScreen'

setUpTaskScreens()

function checkbox(name: string): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>('checkbox', { name })
}

function findCheckbox(name: string): Promise<HTMLInputElement> {
  return screen.findByRole<HTMLInputElement>('checkbox', { name })
}

function occurrencePath(): string {
  return `${TASKS_PATH}/${RECURRING_ID}/occurrences/${TODAY}/status`
}

describe('a task row completion', () => {
  it('checks at once and goes back with the alert when the request fails', async () => {
    let release: (reply: ApiReply) => void = () => undefined
    const pending = new Promise<ApiReply>((resolve) => {
      release = resolve
    })
    const base = tasksResponder()
    mockApi((request) => {
      if (request.method === 'POST' && request.url === `${TASKS_PATH}/${TODAY_ID}/complete`) {
        return pending
      }
      return base(request)
    })
    renderApp('/today')
    await findTodayHeading()

    const row = await findCheckbox('Oznacz jako ukończone: Zamówić materiały')
    fireEvent.click(row)
    await waitFor(() => {
      expect(checkbox('Wznów: Zamówić materiały').checked).toBe(true)
    })

    release(internalFailure())
    await waitFor(() => {
      expect(checkbox('Oznacz jako ukończone: Zamówić materiały').checked).toBe(false)
    })
    expect(await screen.findByText('Nie udało się zmienić zadania.')).toBeTruthy()
  })
})

describe('a repeating task occurrence row', () => {
  it('sets COMPLETED and clears the stored status again', async () => {
    const requests = mockApi(tasksResponder())
    renderApp('/today')
    await findTodayHeading()

    const row = await findCheckbox('Oznacz jako ukończone: Kopia zapasowa')
    fireEvent.click(row)
    await waitFor(() => {
      expect(
        requests.some((request) => request.method === 'PUT' && request.url === occurrencePath()),
      ).toBe(true)
    })
    expect(
      JSON.parse(requests.find((request) => request.method === 'PUT')?.data as string),
    ).toEqual({ status: 'COMPLETED' })
    await waitFor(() => {
      expect(checkbox('Wznów: Kopia zapasowa').checked).toBe(true)
    })

    fireEvent.click(checkbox('Wznów: Kopia zapasowa'))
    await waitFor(() => {
      expect(
        requests.some((request) => request.method === 'DELETE' && request.url === occurrencePath()),
      ).toBe(true)
    })
    await waitFor(() => {
      expect(checkbox('Oznacz jako ukończone: Kopia zapasowa').checked).toBe(false)
    })
    expect(
      requests.some((request) => request.method === 'GET' && request.url === OCCURRENCES_PATH),
    ).toBe(true)
  })
})

describe('a skipped occurrence row', () => {
  it('shows it as skipped and clears it back to open', async () => {
    const requests = mockApi(
      tasksResponder({
        tasks: DEFAULT_DATASET.tasks,
        occurrences: [{ ...OCCURRENCE_TODAY, status: 'SKIPPED' }],
      }),
    )
    renderApp('/today')
    await findTodayHeading()

    expect(await screen.findByText('Pominięte')).toBeTruthy()
    const row = await findCheckbox('Oznacz jako otwarte: Kopia zapasowa')
    expect(row.checked).toBe(false)
    fireEvent.click(row)

    await waitFor(() => {
      expect(
        requests.some((request) => request.method === 'DELETE' && request.url === occurrencePath()),
      ).toBe(true)
    })
    expect(
      requests.some((request) => request.method === 'PUT' && request.url === occurrencePath()),
    ).toBe(false)
    await waitFor(() => {
      expect(checkbox('Oznacz jako ukończone: Kopia zapasowa').checked).toBe(false)
    })
  })
})
