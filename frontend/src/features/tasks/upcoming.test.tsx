import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { apiKey, mockApi } from '../../test/apiAdapter'
import { internalFailure } from '../../test/taskListsApi'
import { DEFAULT_DATASET, TASKS_PATH, TASK_NEXT_WEEK, tasksResponder } from '../../test/tasksApi'
import { AFTER_MIDNIGHT, BEFORE_MIDNIGHT } from '../../test/tasksMidnight'
import { renderTaskRoute, setUpTaskScreens } from '../../test/tasksScreen'

setUpTaskScreens()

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
