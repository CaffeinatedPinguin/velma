import { describe, expect, it } from 'vitest'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { droppedIds, sortByDay, withDayPositions } from './dayOrder'

const task = (id: string, dayPosition?: number): TaskResponse =>
  ({ id, ...(dayPosition === undefined ? {} : { dayPosition }) }) as TaskResponse

const idsOf = (tasks: readonly TaskResponse[]): string[] => tasks.map((row) => row.id)

describe('the manual order of a day', () => {
  it('puts ordered tasks first and keeps the rest as they came', () => {
    expect(idsOf(sortByDay([task('a'), task('b', 2), task('c'), task('d', 1)]))).toEqual([
      'd',
      'b',
      'a',
      'c',
    ])
  })

  it('moves the dragged row to the place of the row it is dropped on', () => {
    const day = [task('a'), task('b'), task('c')]

    expect(droppedIds(day, 'c', 'a')).toEqual(['c', 'a', 'b'])
    expect(droppedIds(day, 'a', 'a')).toBeNull()
    expect(droppedIds(day, 'a', 'elsewhere')).toBeNull()
  })

  it('numbers only the ordered tasks, as the server does', () => {
    const next = withDayPositions([task('a'), task('b'), task('other', 7)], ['b', 'a'])

    expect(next.map((row) => row.dayPosition)).toEqual([2, 1, 7])
  })
})
