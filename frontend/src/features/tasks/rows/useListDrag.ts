import type { TaskListResponse } from '../../../shared/api/generated/types'
import { DragKind } from './useDragAnnouncements'
import { useRowsDrag } from './useRowsDrag'
import type { RowsDragModel } from './useRowsDrag'

export type ListDragModel = RowsDragModel

/** The list screen wraps the shared row drag with the list wording. */
export function useListDrag(
  lists: readonly TaskListResponse[],
  precisePointer: boolean,
  onDrop: (activeId: string, overId: string) => void,
): ListDragModel {
  return useRowsDrag(lists, precisePointer, onDrop, DragKind.LIST)
}
