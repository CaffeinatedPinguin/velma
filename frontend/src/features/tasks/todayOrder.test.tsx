import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TASK_OVERDUE, tasksResponder } from '../../test/tasksApi'
import { findTodayHeading, renderTaskScreen, setUpTaskScreens } from '../../test/tasksScreen'

setUpTaskScreens()

const undated = (id: string, title: string, dayPosition: number): typeof TASK_OVERDUE => ({
  ...TASK_OVERDUE,
  id,
  title,
  startAt: null,
  dueDay: null,
  overdue: false,
  dayPosition,
})

const SECOND = undated('77777777-7777-4777-8777-777777777777', 'Drugie', 2)
const FIRST = undated('88888888-8888-4888-8888-888888888888', 'Pierwsze', 1)

describe('the manual order on Today', () => {
  it('shows the tasks in the order the person stored', async () => {
    renderTaskScreen('/today', tasksResponder({ tasks: [SECOND, FIRST], occurrences: [] }))
    await findTodayHeading()

    const rows = await screen.findAllByRole('button', { name: /^(Pierwsze|Drugie)$/ })

    expect(rows.map((row) => row.textContent)).toEqual([FIRST.title, SECOND.title])
  })
})
