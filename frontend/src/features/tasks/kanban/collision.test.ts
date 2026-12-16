import type { CollisionDetection } from '@dnd-kit/core'
import { describe, expect, it } from 'vitest'
import { boardCollision } from './collision'

type Args = Parameters<CollisionDetection>[0]

const rect = (top: number, height: number): Args['collisionRect'] => ({
  top,
  bottom: top + height,
  left: 0,
  right: 200,
  width: 200,
  height,
})

const RECTS = new Map([
  ['column:a', rect(0, 600)],
  ['card', rect(40, 60)],
])

function hitsAt(y: number): string[] {
  const args = {
    active: { id: 'moving' },
    collisionRect: rect(y - 30, 60),
    droppableRects: RECTS,
    droppableContainers: [...RECTS.keys()].map((id) => ({ id })),
    pointerCoordinates: { x: 100, y },
  } as unknown as Args
  return boardCollision(args).map((hit) => String(hit.id))
}

describe('the drop target on the board', () => {
  it('is the card under the pointer', () => {
    expect(hitsAt(60)).toEqual(['card'])
  })

  it('is the column, and so its end, below the last card', () => {
    expect(hitsAt(400)).toEqual(['column:a'])
  })
})
