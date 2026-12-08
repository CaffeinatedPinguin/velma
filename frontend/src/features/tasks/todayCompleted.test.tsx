import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ApiRequest } from '../../test/apiAdapter'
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
  completedAt: FROZEN_NOW,
  overdue: false,
}

function reopenWrites(requests: readonly ApiRequest[]): number {
  return requests.filter(
    (request) =>
      request.method === 'POST' && request.url === `${TASKS_PATH}/${COMPLETED_TODAY_ID}/reopen`,
  ).length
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

    fireEvent.click(within(section).getByRole('button', { name: 'Pokaż' }))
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
