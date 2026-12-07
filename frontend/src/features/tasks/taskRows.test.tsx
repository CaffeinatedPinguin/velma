import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../../test/apiAdapter'
import type { ApiReply } from '../../test/apiAdapter'
import {
  DEFAULT_DATASET,
  OCCURRENCE_TODAY,
  OCCURRENCES_PATH,
  TASK_OVERDUE,
  TASK_TODAY,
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

const HIGH_PRIORITY = { ...TASK_OVERDUE, id: 'high', title: 'Wysoki priorytet' }

const MEDIUM_PRIORITY = {
  ...TASK_TODAY,
  id: 'medium',
  title: 'Średni priorytet',
  priority: 'MEDIUM' as const,
}

const LOW_PRIORITY = { ...TASK_TODAY, id: 'low', title: 'Niski priorytet' }

const NO_PRIORITY = {
  ...TASK_TODAY,
  id: 'none',
  title: 'Bez priorytetu',
  priority: 'NONE' as const,
}

async function rowOf(title: string): Promise<HTMLElement> {
  const checkbox = await screen.findByRole<HTMLInputElement>('checkbox', {
    name: `Oznacz jako ukończone: ${title}`,
  })
  const row = checkbox.closest('li')
  if (row === null) {
    throw new Error(`The row of "${title}" is not a list item`)
  }
  return row
}

describe('a priority mark on a task row', () => {
  it('shows a short text mark with its name for every set priority', async () => {
    mockApi(
      tasksResponder({
        tasks: [HIGH_PRIORITY, MEDIUM_PRIORITY, LOW_PRIORITY],
        occurrences: [],
      }),
    )
    renderApp('/today')
    await findTodayHeading()

    const high = await rowOf('Wysoki priorytet')
    expect(within(high).getByText('!!!')).toBeTruthy()
    expect(within(high).getByRole('img', { name: 'Priorytet wysoki' })).toBeTruthy()
    expect(within(high).queryByText('Priorytet wysoki')).toBeNull()

    const medium = await rowOf('Średni priorytet')
    expect(within(medium).getByText('!!')).toBeTruthy()
    expect(within(medium).getByRole('img', { name: 'Priorytet średni' })).toBeTruthy()
    expect(within(medium).queryByText('Priorytet średni')).toBeNull()

    const low = await rowOf('Niski priorytet')
    expect(within(low).getByText('!')).toBeTruthy()
    expect(within(low).getByRole('img', { name: 'Priorytet niski' })).toBeTruthy()
    expect(within(low).queryByText('Priorytet niski')).toBeNull()
  })

  it('renders no mark for a task without a priority', async () => {
    mockApi(tasksResponder({ tasks: [NO_PRIORITY], occurrences: [] }))
    renderApp('/today')
    await findTodayHeading()

    const none = await rowOf('Bez priorytetu')
    expect(within(none).queryByRole('img')).toBeNull()
    expect(within(none).queryByText(/Priorytet/)).toBeNull()
  })
})

describe('the accessible name of a priority mark', () => {
  it('is a single name, not a hidden label duplicating the tooltip', async () => {
    mockApi(tasksResponder({ tasks: [HIGH_PRIORITY], occurrences: [] }))
    renderApp('/today')
    await findTodayHeading()

    const row = await rowOf('Wysoki priorytet')
    const mark = within(row).getByRole('img', { name: 'Priorytet wysoki' })
    expect(mark.textContent).toBe('!!!')
    expect(within(row).queryByText('Priorytet wysoki')).toBeNull()
  })
})

describe('the priority tooltip', () => {
  it('describes the mark on keyboard focus and keeps its accessible name', async () => {
    mockApi(tasksResponder({ tasks: [HIGH_PRIORITY], occurrences: [] }))
    renderApp('/today')
    await findTodayHeading()

    const row = await rowOf('Wysoki priorytet')
    const mark = within(row).getByRole('img', { name: 'Priorytet wysoki' })
    mark.focus()

    const tooltip = await screen.findByRole('tooltip')
    expect(tooltip.textContent).toBe('Priorytet wysoki')
    expect(mark.getAttribute('aria-label')).toBe('Priorytet wysoki')
  })
})

describe('the place of a priority mark in a row', () => {
  it('keeps the mark in the metadata line after the title instead of beside the checkbox', async () => {
    mockApi(tasksResponder({ tasks: [HIGH_PRIORITY], occurrences: [] }))
    renderApp('/today')
    await findTodayHeading()

    const row = await rowOf('Wysoki priorytet')
    const title = within(row).getByText('Wysoki priorytet')
    const mark = within(row).getByRole('img', { name: 'Priorytet wysoki' })
    const due = within(row).getByText(/17:00/)

    expect(title.compareDocumentPosition(mark)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    expect(mark.parentElement).toBe(due.parentElement)
  })
})

describe('the Today counters with a skipped occurrence', () => {
  it('leaves the row visible but out of the screen and group counts', async () => {
    mockApi(
      tasksResponder({
        tasks: DEFAULT_DATASET.tasks,
        occurrences: [{ ...OCCURRENCE_TODAY, status: 'SKIPPED' }],
      }),
    )
    renderApp('/today')
    await findTodayHeading()

    expect(await screen.findByText('Pominięte')).toBeTruthy()
    expect(screen.getByText(/2 zadania/)).toBeTruthy()
    const group = screen.getByRole('region', { name: 'Dziś' })
    expect(within(group).getByText('1 zadanie')).toBeTruthy()
  })

  it('keeps the row when a skipped occurrence is the only one', async () => {
    mockApi(
      tasksResponder({
        tasks: DEFAULT_DATASET.tasks.filter((task) => task.id === RECURRING_ID),
        occurrences: [{ ...OCCURRENCE_TODAY, status: 'SKIPPED' }],
      }),
    )
    renderApp('/today')
    await findTodayHeading()

    const group = await screen.findByRole('region', { name: 'Dziś' })
    expect(within(group).getByText('Pominięte')).toBeTruthy()
    expect(screen.queryByText('Nic na dziś')).toBeNull()
  })
})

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
