import { KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core'
import type { Announcements, DragEndEvent, ScreenReaderInstructions } from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useTranslation } from 'react-i18next'
import type { NoteListResponse } from '../../../shared/api/generated/types'
import { POINTER_DRAG_DISTANCE_PX, TOUCH_DRAG_DELAY_MS, TOUCH_DRAG_TOLERANCE_PX } from './model'

export interface NoteListDragModel {
  readonly sensors: ReturnType<typeof useSensors>
  readonly onDragEnd: (event: DragEndEvent) => void
  readonly announcements: Announcements
  readonly instructions: ScreenReaderInstructions
}

function useAnnouncements(rows: readonly NoteListResponse[]): {
  readonly announcements: Announcements
  readonly instructions: ScreenReaderInstructions
} {
  const { t } = useTranslation()
  const nameOf = (id: string | number): string =>
    rows.find((row) => row.id === String(id))?.name ?? ''

  return {
    announcements: {
      onDragStart: ({ active }) => t('notes.lists.drag.start', { name: nameOf(active.id) }),
      onDragOver: ({ active, over }) =>
        over === null
          ? t('notes.lists.drag.outside', { name: nameOf(active.id) })
          : t('notes.lists.drag.over', {
              name: nameOf(active.id),
              overName: nameOf(over.id),
            }),
      onDragEnd: ({ active, over }) =>
        over === null
          ? t('notes.lists.drag.dropped', { name: nameOf(active.id) })
          : t('notes.lists.drag.droppedOn', {
              name: nameOf(active.id),
              overName: nameOf(over.id),
            }),
      onDragCancel: ({ active }) => t('notes.lists.drag.cancel', { name: nameOf(active.id) }),
    },
    instructions: {
      draggable: t('notes.lists.drag.instructions'),
    },
  }
}

export function useNoteListDrag(
  rows: readonly NoteListResponse[],
  precisePointer: boolean,
  onDrop: (activeId: string, overId: string) => void,
): NoteListDragModel {
  const pointer = useSensor(PointerSensor, {
    activationConstraint: { distance: POINTER_DRAG_DISTANCE_PX },
  })
  const touch = useSensor(TouchSensor, {
    activationConstraint: { delay: TOUCH_DRAG_DELAY_MS, tolerance: TOUCH_DRAG_TOLERANCE_PX },
  })
  const keyboard = useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  const sensors = useSensors(...(precisePointer ? [pointer, keyboard] : [touch, keyboard]))
  const wording = useAnnouncements(rows)

  return {
    sensors,
    ...wording,
    onDragEnd: (event) => {
      const { active, over } = event

      if (over !== null && active.id !== over.id) {
        onDrop(String(active.id), String(over.id))
      }
    },
  }
}
