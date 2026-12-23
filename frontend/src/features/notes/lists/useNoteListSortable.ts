import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { CSSProperties } from 'react'

type SortableRow = ReturnType<typeof useSortable>

export interface NoteListSortableRow {
  readonly rowRef: SortableRow['setNodeRef']
  readonly activatorRef: SortableRow['setActivatorNodeRef']
  readonly activatorAttributes: SortableRow['attributes']
  readonly activatorListeners: SortableRow['listeners']
  readonly style: CSSProperties
  readonly dragging: boolean
}

export function useNoteListSortable(id: string, disabled: boolean): NoteListSortableRow {
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled })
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
  }
}
