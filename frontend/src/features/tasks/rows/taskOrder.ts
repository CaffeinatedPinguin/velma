import type { TaskResponse } from '../../../shared/api/generated/types'
import type { MoveDirection } from '../model'
import { MoveDirection as Direction } from '../model'

/**
 * The intent behind a task move, kept instead of a number: a retry takes the
 * position again from the open rows as they are at that moment.
 */
export type TaskMoveIntent =
  | { readonly kind: 'direction'; readonly id: string; readonly direction: MoveDirection }
  | { readonly kind: 'over'; readonly id: string; readonly overId: string }

/**
 * The 1-based position of the neighbouring open row, or null on the edge. The
 * server keeps the open positions dense, so the index in the open list is the
 * position the API takes.
 */
export function neighbourTaskPosition(
  tasks: readonly TaskResponse[],
  id: string,
  direction: MoveDirection,
): number | null {
  const index = tasks.findIndex((task) => task.id === id)

  if (index < 0) {
    return null
  }

  const step = direction === Direction.UP ? -1 : 1
  const target = index + step

  if (target < 0 || target >= tasks.length) {
    return null
  }

  return target + 1
}

/** The one place that turns a task move intent into the position the API takes. */
export function resolveTaskMove(
  tasks: readonly TaskResponse[],
  intent: TaskMoveIntent,
): number | null {
  if (intent.kind === 'direction') {
    return neighbourTaskPosition(tasks, intent.id, intent.direction)
  }

  const overIndex = tasks.findIndex((task) => task.id === intent.overId)

  return overIndex < 0 ? null : overIndex + 1
}

/** The order the screen shows while the position request is in flight. */
export function reorderTasks(
  tasks: readonly TaskResponse[],
  id: string,
  targetPosition: number,
): TaskResponse[] {
  const from = tasks.findIndex((task) => task.id === id)

  if (from < 0) {
    return [...tasks]
  }

  const to = Math.min(Math.max(targetPosition - 1, 0), tasks.length - 1)

  if (from === to) {
    return [...tasks]
  }

  const next = [...tasks]
  const [moved] = next.splice(from, 1)

  if (moved !== undefined) {
    next.splice(to, 0, moved)
  }

  return next
}
