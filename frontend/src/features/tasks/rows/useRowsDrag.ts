import { KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { POINTER_DRAG_DISTANCE_PX, TOUCH_DRAG_DELAY_MS, TOUCH_DRAG_TOLERANCE_PX } from '../model'
import { useDragAnnouncements } from './useDragAnnouncements'
import type { DragAnnouncements, DragKind, DragRow } from './useDragAnnouncements'

export interface RowsDragModel extends DragAnnouncements {
  readonly sensors: ReturnType<typeof useSensors>
  readonly onDragEnd: (event: DragEndEvent) => void
}

// A precise pointer gets the handle; a touch device holds the row (dnd-kit's
// delay and tolerance keep taps and scrolling intact). The keyboard sensor
// stays for the list rows, whose touch body also drags from the keyboard; a
// touch task row leaves Enter and Space to its title button and offers the same
// order in the row menu, so its instruction names that menu.
// The list screen and the open task rows share this one mechanism.
export function useRowsDrag(
  rows: readonly DragRow[],
  precisePointer: boolean,
  onDrop: (activeId: string, overId: string) => void,
  kind: DragKind,
): RowsDragModel {
  const pointer = useSensor(PointerSensor, {
    activationConstraint: { distance: POINTER_DRAG_DISTANCE_PX },
  })
  const touch = useSensor(TouchSensor, {
    activationConstraint: { delay: TOUCH_DRAG_DELAY_MS, tolerance: TOUCH_DRAG_TOLERANCE_PX },
  })
  const keyboard = useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  const sensors = useSensors(...(precisePointer ? [pointer, keyboard] : [touch, keyboard]))
  const announcements = useDragAnnouncements(rows, kind, precisePointer)

  return {
    sensors,
    ...announcements,
    onDragEnd: (event) => {
      const { active, over } = event

      if (over !== null && active.id !== over.id) {
        onDrop(String(active.id), String(over.id))
      }
    },
  }
}
