import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { TaskResponse } from '../../shared/api/generated/types'
import { startEditing } from '../../test/startEditing'
import { TODAY, TASK_TODAY, tasksResponder } from '../../test/tasksApi'
import { findTodayHeading, renderTaskScreen, setUpTaskScreens } from '../../test/tasksScreen'

setUpTaskScreens()

const NO_DUE_TASK: TaskResponse = {
  ...TASK_TODAY,
  id: '11111111-1111-4111-8111-111111111111',
  title: 'Zadanie bez terminu',
  startAt: null,
  dueDay: TODAY,
  createdAt: '2026-12-01T08:00:00Z',
  reminders: [],
}

const RANGE_TASK: TaskResponse = {
  ...TASK_TODAY,
  id: '22222222-2222-4222-8222-222222222222',
  title: 'Zadanie zakresowe',
  startAt: null,
  startDate: TODAY,
  endDateExclusive: '2026-12-10',
  dueDay: TODAY,
  createdAt: '2026-12-01T08:00:00Z',
  reminders: [],
}

const POINT_TASK: TaskResponse = {
  ...TASK_TODAY,
  reminders: [],
}

async function openReminderDialog(task: TaskResponse): Promise<HTMLElement> {
  renderTaskScreen('/today', tasksResponder({ tasks: [task], occurrences: [] }))
  await findTodayHeading()
  fireEvent.click(await screen.findByRole('button', { name: task.title }))
  await startEditing()
  fireEvent.click(await screen.findByRole('button', { name: 'Przypomnienia: brak' }))
  const dialog = await screen.findByRole('dialog')

  return dialog
}

async function openReminders(task: TaskResponse): Promise<HTMLElement> {
  const dialog = await openReminderDialog(task)

  fireEvent.click(within(dialog).getByRole('button', { name: '+ Dodaj własne przypomnienie' }))

  return dialog
}

interface ReminderControls {
  readonly input: HTMLElement
  readonly add: HTMLButtonElement
}

function reminderControls(dialog: HTMLElement): ReminderControls {
  return {
    input: within(dialog).getByLabelText('Minuty przed terminem'),
    add: within(dialog).getByRole<HTMLButtonElement>('button', { name: 'Dodaj' }),
  }
}

function addReminder(input: HTMLElement, add: HTMLElement, minutes: number): void {
  fireEvent.change(input, { target: { value: String(minutes) } })
  fireEvent.click(add)
}

const REMINDER_SCHEDULE_RULE = 'Przypomnienia wymagają pojedynczego dnia lub godziny.'

describe('the reminder schedule rules', () => {
  it('blocks reminders when the task has no schedule', async () => {
    const dialog = await openReminderDialog(NO_DUE_TASK)

    expect(within(dialog).getByText(REMINDER_SCHEDULE_RULE)).toBeTruthy()
    expect(within(dialog).queryByLabelText('Minuty przed terminem')).toBeNull()
  })

  it('blocks reminders for a range', async () => {
    const dialog = await openReminderDialog(RANGE_TASK)

    expect(within(dialog).getByText(REMINDER_SCHEDULE_RULE)).toBeTruthy()
    expect(within(dialog).queryByLabelText('Minuty przed terminem')).toBeNull()
  })
})

describe('a duplicate reminder', () => {
  it('adds one unique value and rejects the same value again', async () => {
    const dialog = await openReminders(POINT_TASK)
    const { input, add } = reminderControls(dialog)

    addReminder(input, add, 15)
    expect(within(dialog).getByRole('button', { name: 'Usuń przypomnienie: 15 min' })).toBeTruthy()
    const preset = within(dialog).getByRole<HTMLButtonElement>('button', { name: '15 min' })

    expect(preset.disabled).toBe(true)

    addReminder(input, add, 15)
    expect(within(dialog).getByText('Przypomnienie zadania jest nieprawidłowe.')).toBeTruthy()
    expect(within(dialog).getAllByRole('button', { name: /Usuń przypomnienie/ })).toHaveLength(1)
  })
})

describe('the reminder limit', () => {
  it('stops at ten reminders and removes one again', async () => {
    const dialog = await openReminders(POINT_TASK)
    const { input, add } = reminderControls(dialog)

    for (let minutes = 1; minutes <= 10; minutes += 1) {
      addReminder(input, add, minutes)
    }

    const rows = within(dialog).getAllByRole('button', { name: /Usuń przypomnienie/ })

    expect(rows).toHaveLength(10)
    expect(add.disabled).toBe(true)

    const [first] = rows

    if (first === undefined) {
      throw new Error('The reminder list has no remove button')
    }

    fireEvent.click(first)
    expect(within(dialog).getAllByRole('button', { name: /Usuń przypomnienie/ })).toHaveLength(9)
    expect(add.disabled).toBe(false)
  })
})
