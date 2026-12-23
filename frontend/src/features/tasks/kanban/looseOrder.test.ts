import { describe, expect, it } from 'vitest'
import { TASK_TODAY } from '../../../test/tasksApi'
import { cardMoveFromDrop, groupBoardColumns, looseOrderAfterMove } from './model'

const loose = ['Alpha', 'Beta', 'Zulu'].map((title) => ({
  ...TASK_TODAY,
  id: title,
  title,
  kanbanColumnId: null,
  kanbanPosition: null,
}))

function refreshedIds(order: string[]): string[] {
  return groupBoardColumns([], loose, order).flatMap((column) =>
    column.cards.map((card) => card.id),
  )
}

describe('card order after the server returns null positions', () => {
  it('keeps a card dropped between two unassigned cards', () => {
    const columns = groupBoardColumns([], loose.slice(0, 2), [])
    const move = cardMoveFromDrop('Zulu', 'Beta', columns)

    if (move === null) {
      throw new Error('Expected a drop target')
    }

    expect(refreshedIds(looseOrderAfterMove(columns, move))).toEqual(['Alpha', 'Zulu', 'Beta'])
  })

  it('reorders from the displayed order and ignores missing cards', () => {
    const columns = groupBoardColumns([], loose, ['Beta', 'missing', 'Alpha'])
    const order = looseOrderAfterMove(columns, {
      taskId: 'Zulu',
      columnId: null,
      targetPosition: 1,
    })

    expect(refreshedIds(order)).toEqual(['Zulu', 'Beta', 'Alpha'])
  })
})
