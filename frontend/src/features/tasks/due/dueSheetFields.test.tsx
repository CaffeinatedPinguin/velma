import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Recurrence } from '../../../shared/api/generated/enums'
import { Language } from '../../../shared/i18n/language'
import { FROZEN_NOW, isDisabled, press, renderDueSheet, useLanguage } from '../../../test/dueSheet'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../../test/viewport'

const SINGLE_DAY = { kind: 'singleDay', startDate: '2026-12-09' } as const
const DAY_RANGE = {
  kind: 'dayRange',
  startDate: '2026-12-08',
  endDateExclusive: '2026-12-12',
} as const
const REMINDER_SCHEDULE_RULE = 'Przypomnienia wymagają pojedynczego dnia lub godziny.'
const RECURRENCE_RULE = 'Powtarzanie wymaga pojedynczego dnia lub zakresu godzin w tym samym dniu.'

beforeEach(async () => {
  viewport(DESKTOP_WIDTH)
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(FROZEN_NOW))
  await useLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  viewport(DESKTOP_WIDTH)
})

function openCustomReminder(): HTMLElement {
  fireEvent.click(screen.getByRole('button', { name: '+ Dodaj własne przypomnienie' }))

  return screen.getByLabelText('Minuty przed terminem')
}

function addCustomReminder(minutes: number): void {
  fireEvent.change(openCustomReminder(), { target: { value: String(minutes) } })
  press('Dodaj')
}

describe('the phone clear action', () => {
  it('is enabled when the task has something to clear, even before an edit', () => {
    viewport(PHONE_WIDTH)
    renderDueSheet({ value: SINGLE_DAY })

    expect(isDisabled('Wyczyść')).toBe(false)
  })

  it('is disabled when the draft and the task hold nothing to clear', () => {
    viewport(PHONE_WIDTH)
    renderDueSheet({ value: null })

    expect(isDisabled('Wyczyść')).toBe(true)
  })
})

describe('the reminders in the due sheet', () => {
  it('adds ready and custom values and applies them together with the schedule', () => {
    const handle = renderDueSheet({ value: SINGLE_DAY, reminders: [15] })

    expect(screen.getByText('15 min przed')).toBeDefined()
    press('1 godz.')
    addCustomReminder(45)
    expect(screen.getByText('1 godz. przed')).toBeDefined()
    expect(screen.getByText('45 min przed')).toBeDefined()

    press('Gotowe')

    expect(handle.onResult).toHaveBeenCalledWith({
      value: SINGLE_DAY,
      reminders: [15, 45, 60],
      recurrence: null,
    })
  })

  it('removes a reminder chip', () => {
    const handle = renderDueSheet({ value: SINGLE_DAY, reminders: [15, 60] })

    fireEvent.click(screen.getByRole('button', { name: 'Usuń przypomnienie: 15 min' }))
    press('Gotowe')

    expect(handle.onResult).toHaveBeenCalledWith({
      value: SINGLE_DAY,
      reminders: [60],
      recurrence: null,
    })
  })
})

describe('the reminder rules in the due sheet', () => {
  it('blocks reminders without a due date', () => {
    renderDueSheet({ value: null, reminders: [15] })

    expect(screen.getByText(REMINDER_SCHEDULE_RULE)).toBeDefined()
    expect(isDisabled('Gotowe')).toBe(true)
    expect(screen.queryByRole('button', { name: '5 min' })).toBeNull()
  })

  it('rejects a custom value that is already on the list', () => {
    renderDueSheet({ value: SINGLE_DAY, reminders: [15] })

    addCustomReminder(15)

    expect(screen.getByText('Przypomnienie zadania jest nieprawidłowe.')).toBeDefined()
    expect(screen.getAllByRole('button', { name: /Usuń przypomnienie/ })).toHaveLength(1)
  })

  it('clears the server field error on the first reminder edit', () => {
    renderDueSheet({
      value: SINGLE_DAY,
      reminders: [],
      remindersFieldError: 'Serwer odrzucił przypomnienia.',
    })

    expect(screen.getByText('Serwer odrzucił przypomnienia.')).toBeDefined()
    press('5 min')
    expect(screen.queryByText('Serwer odrzucił przypomnienia.')).toBeNull()
  })
})

describe('the recurrence in the due sheet', () => {
  it('applies the chosen rule together with the schedule', () => {
    const handle = renderDueSheet({ value: SINGLE_DAY, recurrence: null })

    fireEvent.change(screen.getByLabelText('Powtarzanie'), {
      target: { value: Recurrence.WEEKLY },
    })
    press('Gotowe')

    expect(handle.onResult).toHaveBeenCalledWith({
      value: SINGLE_DAY,
      reminders: [],
      recurrence: Recurrence.WEEKLY,
    })
  })
})

describe('the recurrence rules in the due sheet', () => {
  it('shows only the reason for a range without a rule', () => {
    renderDueSheet({ value: DAY_RANGE, recurrence: null })

    expect(screen.getByText(RECURRENCE_RULE)).toBeDefined()
    expect(screen.queryByLabelText('Powtarzanie')).toBeNull()
  })

  it('blocks a kept rule for a range until it is set back to Never', () => {
    const handle = renderDueSheet({ value: DAY_RANGE, recurrence: Recurrence.WEEKLY })

    expect(screen.getByText(RECURRENCE_RULE)).toBeDefined()
    expect(isDisabled('Gotowe')).toBe(true)

    fireEvent.change(screen.getByLabelText('Powtarzanie'), { target: { value: '' } })
    expect(screen.queryByLabelText('Powtarzanie')).toBeNull()
    press('Gotowe')

    expect(handle.onResult).toHaveBeenCalledWith({
      value: DAY_RANGE,
      reminders: [],
      recurrence: null,
    })
  })

  it('blocks every rule when the task has no schedule', () => {
    renderDueSheet({ value: null, recurrence: Recurrence.DAILY })

    expect(screen.getByText(RECURRENCE_RULE)).toBeDefined()
    expect(isDisabled('Gotowe')).toBe(true)
  })
})
