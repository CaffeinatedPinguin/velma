import type { TaskResponse } from '../../../shared/api/generated/types'
import { useOrderTaskDay } from '../api/dayOrder.queries'
import { droppedIds } from './dayOrder'
import { DragKind } from './useDragAnnouncements'
import { useRowsDrag } from './useRowsDrag'
import type { RowsDragModel } from './useRowsDrag'

export interface DayDragModel {
  readonly drag: RowsDragModel
  readonly pending: boolean
  readonly failed: boolean
}

/** Dropping a row of a day stores the new order; one request at a time. */
export function useDayDrag(tasks: readonly TaskResponse[], precisePointer: boolean): DayDragModel {
  const order = useOrderTaskDay()
  const rows = tasks.map((task) => ({ id: task.id, name: task.title }))
  const drag = useRowsDrag(
    rows,
    precisePointer,
    (activeId, overId) => {
      const ids = droppedIds(tasks, activeId, overId)

      if (ids !== null && !order.isPending) {
        order.mutate(ids)
      }
    },
    DragKind.DAY,
  )

  return { drag, pending: order.isPending, failed: order.isError }
}
