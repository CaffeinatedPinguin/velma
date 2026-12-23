import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { apiKey, mockApi } from '../../test/apiAdapter'
import { internalFailure } from '../../test/taskListsApi'
import {
  DEFAULT_DATASET,
  OCCURRENCE_TOMORROW,
  TASK_NEXT_WEEK,
  TASK_RECURRING,
  TASK_TOMORROW,
  TASKS_PATH,
  TOMORROW,
  tasksResponder,
} from '../../test/tasksApi'
import { AFTER_MIDNIGHT, BEFORE_MIDNIGHT } from '../../test/tasksMidnight'
import { renderTaskRoute, setUpTaskScreens } from '../../test/tasksScreen'

setUpTaskScreens()

const ALL_DAY_TOMORROW_ID = '11111111-1111-4111-8111-111111111112'
const ALL_DAY_TOMORROW = {
  ...TASK_TOMORROW,
  id: ALL_DAY_TOMORROW_ID,
  title: 'Całodniowe jutro',
  startDate: TOMORROW,
  endDateExclusive: '2026-12-09',
  startAt: null,
  endAt: null,
}

const RANGE_TOMORROW_ID = '22222222-2222-4222-8222-222222222223'
const RANGE_TOMORROW = {
  ...TASK_TOMORROW,
  id: RANGE_TOMORROW_ID,
  title: 'Zakres do jutra',
  startDate: '2026-12-07',
  endDateExclusive: '2026-12-09',
  startAt: null,
  endAt: null,
}

describe('the Upcoming days', () => {
  it('groups the tasks and the occurrences by day', async () => {
    mockApi(
      tasksResponder({
        tasks: [...DEFAULT_DATASET.tasks, TASK_NEXT_WEEK],
        occurrences: DEFAULT_DATASET.occurrences,
      }),
    )
    renderTaskRoute('/upcoming')

    expect(await screen.findByRole('heading', { level: 1, name: 'Nadchodzące' })).toBeTruthy()
    const tuesday = await screen.findByRole('region', { name: 'Wtorek, 8 grudnia' })

    expect(within(tuesday).getByText('Przegląd kopii')).toBeTruthy()
    expect(within(tuesday).getByText('Kopia zapasowa')).toBeTruthy()
    expect(within(tuesday).getByText('2 zadania')).toBeTruthy()

    const thursday = screen.getByRole('region', { name: 'Czwartek, 10 grudnia' })

    expect(within(thursday).getByText('Zadanie w przyszłym tygodniu')).toBeTruthy()
    expect(within(thursday).getByText('1 zadanie')).toBeTruthy()
  })

  it('puts a task on the due day of the profile zone, not the wall clock of its zone', async () => {
    mockApi(tasksResponder({ tasks: [AFTER_MIDNIGHT, BEFORE_MIDNIGHT], occurrences: [] }))
    renderTaskRoute('/upcoming')

    const tuesday = await screen.findByRole('region', { name: 'Wtorek, 8 grudnia' })

    expect(within(tuesday).getByText('Przed północą u zadania')).toBeTruthy()
    expect(within(tuesday).queryByText('Po północy u zadania')).toBeNull()
    expect(screen.queryByText('Po północy u zadania')).toBeNull()
  })
})

describe('the due text of an Upcoming day', () => {
  it('hides a whole-day date but keeps times and multi-day ranges', async () => {
    mockApi(
      tasksResponder({
        tasks: [ALL_DAY_TOMORROW, TASK_TOMORROW, RANGE_TOMORROW],
        occurrences: [],
      }),
    )
    renderTaskRoute('/upcoming')

    const tuesday = await screen.findByRole('region', { name: 'Wtorek, 8 grudnia' })

    expect(within(tuesday).getByText('Całodniowe jutro')).toBeTruthy()
    expect(within(tuesday).queryByText('Wt, 8 gru')).toBeNull()
    expect(within(tuesday).getByText('09:00')).toBeTruthy()
    expect(within(tuesday).getByText('7–8 gru')).toBeTruthy()
  })
})

describe('the Upcoming counters with a skipped occurrence', () => {
  it('leaves the row visible but out of the day and screen counts', async () => {
    mockApi(
      tasksResponder({
        tasks: [TASK_TOMORROW, TASK_RECURRING],
        occurrences: [{ ...OCCURRENCE_TOMORROW, status: 'SKIPPED' }],
      }),
    )
    renderTaskRoute('/upcoming')

    const tuesday = await screen.findByRole('region', { name: 'Wtorek, 8 grudnia' })

    expect(within(tuesday).getByText('Pominięte')).toBeTruthy()
    expect(within(tuesday).getByText('1 zadanie')).toBeTruthy()
    expect(screen.getAllByText('1 zadanie')).toHaveLength(2)
  })

  it('keeps a day whose only row is a skipped occurrence', async () => {
    mockApi(
      tasksResponder({
        tasks: [TASK_RECURRING],
        occurrences: [{ ...OCCURRENCE_TOMORROW, status: 'SKIPPED' }],
      }),
    )
    renderTaskRoute('/upcoming')

    const tuesday = await screen.findByRole('region', { name: 'Wtorek, 8 grudnia' })

    expect(within(tuesday).getByText('Pominięte')).toBeTruthy()
    expect(within(tuesday).getByText('0 zadań')).toBeTruthy()
    expect(screen.queryByText('Nic nadchodzącego')).toBeNull()
  })
})

describe('the Upcoming states', () => {
  it('shows the empty card when the window has nothing', async () => {
    mockApi(tasksResponder({ tasks: [], occurrences: [] }))
    renderTaskRoute('/upcoming')

    expect(await screen.findByText('Nic nadchodzącego')).toBeTruthy()
  })

  it('shows the load error with a retry', async () => {
    mockApi(
      tasksResponder(DEFAULT_DATASET, {
        [apiKey('GET', TASKS_PATH)]: internalFailure(),
      }),
    )
    renderTaskRoute('/upcoming')

    expect(await screen.findByText('Nie udało się wczytać zadań.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Spróbuj ponownie' })).toBeTruthy()
  })
})
