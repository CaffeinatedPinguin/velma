import { closestCorners, pointerWithin } from '@dnd-kit/core'
import type { CollisionDetection } from '@dnd-kit/core'
import { isColumnDroppable } from './model'

/**
 * What the pointer is over decides: a card, else the column itself, so the empty
 * space under the last card means the end of that column. The keyboard has no
 * pointer and keeps the nearest corners.
 */
export const boardCollision: CollisionDetection = (args) => {
  const hits = pointerWithin(args)
  if (hits.length === 0) {
    return closestCorners(args)
  }
  const cards = hits.filter((hit) => !isColumnDroppable(String(hit.id)))
  return cards.length > 0 ? cards : hits
}
