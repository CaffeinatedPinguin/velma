import type { CollisionDetection } from '@dnd-kit/core'
import { describe, expect, it } from 'vitest'
import { boardCollisionFor } from './collision'
import type { BoardColumn } from './model'

type Args = Parameters<CollisionDetection>[0]

const rect = (top: number, height: number): Args['collisionRect'] => ({
  top,
  bottom: top + height,
  left: 0,
  right: 200,
  width: 200,
  height,
})

// Two cards with a gap between them, inside a column that reaches far lower.
const RECTS = new Map([
  ['column:a', rect(0, 600)],
  ['first', rect(40, 60)],
  ['second', rect(110, 60)],
])

const COLUMNS = [{ id: 'a', system: false, cards: [{ id: 'first' }, { id: 'second' }] }]

function hitAt(y: number, active = 'moving'): string[] {
  const args = {
    active: { id: active },
    collisionRect: rect(y - 30, 60),
    droppableRects: RECTS,
    droppableContainers: [...RECTS.keys()].map((id) => ({ id })),
    pointerCoordinates: { x: 100, y },
  } as unknown as Args
  const collide = boardCollisionFor(COLUMNS as unknown as BoardColumn[])

  return collide(args).map((hit) => String(hit.id))
}

describe('the drop target on the board', () => {
  it('is the card under the pointer', () => {
    expect(hitAt(60)).toEqual(['first'])
  })

  it('is the card below a gap, or the first card above the cards', () => {
    expect(hitAt(105)).toEqual(['second'])
    expect(hitAt(10)).toEqual(['first'])
  })

  it('is the card above a gap for a card dragged down its own column', () => {
    expect(hitAt(105, 'first')).toEqual(['first'])
  })

  it('is the column, and so its end, only under the last card', () => {
    expect(hitAt(400)).toEqual(['column:a'])
  })
})
