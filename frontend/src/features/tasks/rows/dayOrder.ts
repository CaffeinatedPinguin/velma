import { arrayMove } from '@dnd-kit/sortable'
import type { TaskResponse } from '../../../shared/api/generated/types'

function placeOf(task: TaskResponse): number {
  return task.dayPosition ?? Number.MAX_SAFE_INTEGER
}

/** The person's own order of a day; tasks never ordered keep their order after the ordered ones. */
export function sortByDay(tasks: readonly TaskResponse[]): TaskResponse[] {
  return [...tasks].sort((left, right) => placeOf(left) - placeOf(right))
}

/** The ids of a day after one row is dropped on another; null when nothing moves. */
export function droppedIds(
  tasks: readonly TaskResponse[],
  activeId: string,
  overId: string,
): string[] | null {
  const ids = tasks.map((task) => task.id)
  const from = ids.indexOf(activeId)
  const to = ids.indexOf(overId)

  return from < 0 || to < 0 || from === to ? null : arrayMove(ids, from, to)
}

/** The cached rows as the server will number them after storing this order. */
export function withDayPositions(
  tasks: readonly TaskResponse[],
  ids: readonly string[],
): TaskResponse[] {
  return tasks.map((task) => {
    const index = ids.indexOf(task.id)

    return index < 0 ? task : { ...task, dayPosition: index + 1 }
  })
}
