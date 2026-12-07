import { describe, expect, it } from 'vitest'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { dueDateWillChange, moveTaskToToday, shiftDueToDate } from './dueShift'

const TARGET = '2026-12-07'
const TASK_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'

function task(overrides: Partial<TaskResponse>): TaskResponse {
  return {
    id: TASK_ID,
    title: 'Zadanie',
    description: null,
    priority: 'NONE',
    listId: null,
    kanbanColumnId: null,
    kanbanPosition: null,
    tagIds: [],
    recurrence: null,
    zone: 'Europe/Warsaw',
    startDate: null,
    endDateExclusive: null,
    startAt: null,
    endAt: null,
    completedAt: null,
    archivedAt: null,
    overdue: true,
    reminders: [],
    ...overrides,
  }
}

describe('moving an overdue whole-day due date to the business today', () => {
  it('turns a whole day into the target day', () => {
    expect(shiftDueToDate(task({ startDate: '2026-12-05' }), TARGET)).toEqual({
      startDate: TARGET,
      endDateExclusive: null,
      startAt: null,
      endAt: null,
    })
  })

  it('keeps the one-day shape with its explicit end', () => {
    expect(
      shiftDueToDate(task({ startDate: '2026-12-05', endDateExclusive: '2026-12-06' }), TARGET),
    ).toEqual({
      startDate: TARGET,
      endDateExclusive: '2026-12-08',
      startAt: null,
      endAt: null,
    })
  })

  it('shifts both ends of a multi-day range by the same number of days', () => {
    expect(
      shiftDueToDate(task({ startDate: '2026-12-03', endDateExclusive: '2026-12-06' }), TARGET),
    ).toEqual({
      startDate: TARGET,
      endDateExclusive: '2026-12-10',
      startAt: null,
      endAt: null,
    })
  })
})

describe('moving an overdue timed due date to the business today', () => {
  it('keeps the local time of a point', () => {
    expect(shiftDueToDate(task({ startAt: '2026-12-05T17:30' }), TARGET)).toEqual({
      startDate: null,
      endDateExclusive: null,
      startAt: '2026-12-07T17:30',
      endAt: null,
    })
  })

  it('moves a one-day timed range to the target day', () => {
    expect(
      shiftDueToDate(task({ startAt: '2026-12-05T09:00', endAt: '2026-12-05T10:30' }), TARGET),
    ).toEqual({
      startDate: null,
      endDateExclusive: null,
      startAt: '2026-12-07T09:00',
      endAt: '2026-12-07T10:30',
    })
  })

  it('shifts a multi-day timed range by the same number of days', () => {
    expect(
      shiftDueToDate(task({ startAt: '2026-12-04T09:00', endAt: '2026-12-06T11:00' }), TARGET),
    ).toEqual({
      startDate: null,
      endDateExclusive: null,
      startAt: '2026-12-07T09:00',
      endAt: '2026-12-09T11:00',
    })
  })
})

describe('whether "Przełóż na dziś" changes the due date', () => {
  it('skips a point whose day is already the target day', () => {
    expect(dueDateWillChange(task({ startAt: `${TARGET}T09:00` }), TARGET)).toBe(false)
  })

  it('skips a whole day that is already the target day', () => {
    expect(dueDateWillChange(task({ startDate: TARGET }), TARGET)).toBe(false)
  })

  it('moves a point from another day', () => {
    expect(dueDateWillChange(task({ startAt: '2026-12-05T17:00' }), TARGET)).toBe(true)
  })
})

describe('the full update body for "Przełóż na dziś"', () => {
  it('keeps the title, priority, list, tags, recurrence, zone and reminders', () => {
    const value = task({
      title: 'Wysłać fakturę',
      description: 'Opis',
      priority: 'HIGH',
      listId: '11111111-1111-4111-8111-111111111111',
      kanbanColumnId: '22222222-2222-4222-8222-222222222222',
      tagIds: ['33333333-3333-4333-8333-333333333333'],
      recurrence: 'WEEKLY',
      reminders: [15],
      startAt: '2026-12-05T17:00',
    })

    expect(moveTaskToToday(value, TARGET)).toEqual({
      title: 'Wysłać fakturę',
      description: 'Opis',
      priority: 'HIGH',
      listId: '11111111-1111-4111-8111-111111111111',
      kanbanColumnId: '22222222-2222-4222-8222-222222222222',
      tagIds: ['33333333-3333-4333-8333-333333333333'],
      recurrence: 'WEEKLY',
      zone: 'Europe/Warsaw',
      reminders: [15],
      startDate: null,
      endDateExclusive: null,
      startAt: '2026-12-07T17:00',
      endAt: null,
    })
  })

  it('never shares the reminder array with the task', () => {
    const value = task({ reminders: [15], startAt: '2026-12-05T17:00' })

    expect(moveTaskToToday(value, TARGET).reminders).not.toBe(value.reminders)
  })
})
