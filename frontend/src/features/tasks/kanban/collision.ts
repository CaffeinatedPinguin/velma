import { closestCorners, pointerWithin } from '@dnd-kit/core'
import type { Collision, CollisionDetection } from '@dnd-kit/core'
import type { BoardColumn } from './model'
import { droppableId, isColumnDroppable } from './model'

type Args = Parameters<CollisionDetection>[0]

/**
 * The card a pointer between cards or above them means: the one below the gap,
 * or the one above it for a card dragged down its own column, which lands after
 * the card it is dropped on. Below the last card there is none.
 */
function cardAtGap(args: Args, cardIds: readonly string[], y: number): string | undefined {
  const below = cardIds.findIndex((id) => (args.droppableRects.get(id)?.bottom ?? 0) > y)

  if (below < 0) {
    return undefined
  }

  const from = cardIds.indexOf(String(args.active.id))

  return cardIds[from >= 0 && from < below ? below - 1 : below]
}

function inColumn(args: Args, column: Collision, columns: readonly BoardColumn[]): Collision {
  const cards = columns.find(
    (candidate) => droppableId(candidate.system ? null : candidate.id) === column.id,
  )?.cards
  const y = args.pointerCoordinates?.y

  if (cards === undefined || y === undefined) {
    return column
  }

  const id = cardAtGap(
    args,
    cards.map((card) => card.id),
    y,
  )

  return id === undefined ? column : { id }
}

/**
 * What the pointer is over decides: a card, else the card its place in the
 * column points at, and only under the last card the column itself, which means
 * its end. The keyboard has no pointer and keeps the nearest corners.
 */
export function boardCollisionFor(columns: readonly BoardColumn[]): CollisionDetection {
  return (args) => {
    const hits = pointerWithin(args)
    const card = hits.find((hit) => !isColumnDroppable(String(hit.id)))

    if (card !== undefined) {
      return [card]
    }

    const column = hits[0]

    return column === undefined ? closestCorners(args) : [inColumn(args, column, columns)]
  }
}
