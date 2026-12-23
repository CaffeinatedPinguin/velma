import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TASK_OVERDUE, tasksResponder } from '../../test/tasksApi'
import { findTodayHeading, renderTaskScreen, setUpTaskScreens } from '../../test/tasksScreen'

setUpTaskScreens()

const UNDATED = {
  ...TASK_OVERDUE,
  id: '66666666-6666-4666-8666-666666666666',
  title: 'Kiedyś posprzątać',
  startAt: null,
  dueDay: null,
  overdue: false,
}

describe('a task without a date', () => {
  it('waits on Today with a mark', async () => {
    renderTaskScreen('/today', tasksResponder({ tasks: [UNDATED], occurrences: [] }))
    await findTodayHeading()

    const row = (await screen.findByRole('button', { name: UNDATED.title })).closest('li')

    if (row === null) {
      throw new Error('The task title is outside a row')
    }

    expect(
      within(row).getByRole('img', { name: 'Brak terminu, więc zadanie jest na liście Dziś' }),
    ).toBeTruthy()
  })
})
