import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { CSSProperties } from 'react'

type SortableRow = ReturnType<typeof useSortable>

export interface TaskListSortableRow {
  readonly rowRef: SortableRow['setNodeRef']
  readonly activatorRef: SortableRow['setActivatorNodeRef']
  readonly activatorAttributes: SortableRow['attributes']
  readonly activatorListeners: SortableRow['listeners']
  readonly style: CSSProperties
  readonly dragging: boolean
  readonly over: boolean
}

/** The one item shape the shared row drag needs: an id and an accessible name. */
export interface SortableItem {
  readonly id: string
}

// A precise pointer drags by the handle, so the row keeps its menu clickable.
// Without one the row body (not the menu button) is the activator and the touch
// sensor's hold delay separates a drag from a tap or a scroll (ADR 0008). A
// move in flight disables the draggable, so a second one cannot start.
export function useSortableRow(row: SortableItem, disabled: boolean): TaskListSortableRow {
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
    isOver,
  } = useSortable({ id: row.id, disabled })
  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return {
    rowRef: setNodeRef,
    activatorRef: setActivatorNodeRef,
    activatorAttributes: attributes,
    activatorListeners: listeners,
    style,
    dragging: isDragging,
    over: isOver && !isDragging,
  }
}
