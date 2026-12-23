import type { Announcements, ScreenReaderInstructions, UniqueIdentifier } from '@dnd-kit/core'
import { useTranslation } from 'react-i18next'

export const DragKind = {
  LIST: 'list',
  TASK: 'task',
  /** A day view: task rows without a row menu. */
  DAY: 'day',
} as const

export type DragKind = (typeof DragKind)[keyof typeof DragKind]

/** The one item shape the shared row drag needs: an id and an accessible name. */
export interface DragRow {
  readonly id: string
  readonly name: string
}

export interface DragAnnouncements {
  readonly announcements: Announcements
  readonly instructions: ScreenReaderInstructions
}

function keysOf(kind: DragKind): string {
  return kind === DragKind.LIST ? 'tasks.drag' : 'tasks.taskDrag'
}

function taskInstructionsKey(kind: DragKind, precisePointer: boolean): string {
  if (kind === DragKind.DAY && !precisePointer) {
    return 'tasks.taskDrag.dayTouchInstructions'
  }

  if (kind === DragKind.TASK && !precisePointer) {
    return 'tasks.taskDrag.touchInstructions'
  }

  return `${keysOf(kind)}.instructions`
}

// Screen readers hear the same moves in both languages (ADR 0008). The list
// screen and the task rows share the mechanics and differ only in the words.
// A touch task row drags by holding, so its instruction names the row menu for
// the keyboard instead of the space bar the title button no longer binds.
export function useDragAnnouncements(
  rows: readonly DragRow[],
  kind: DragKind,
  precisePointer: boolean,
): DragAnnouncements {
  const { t } = useTranslation()
  const keys = keysOf(kind)
  const nameOf = (id: UniqueIdentifier): string =>
    rows.find((row) => row.id === String(id))?.name ?? ''

  return {
    announcements: {
      onDragStart: ({ active }) => t(`${keys}.start`, { name: nameOf(active.id) }),
      onDragOver: ({ active, over }) =>
        over === null
          ? t(`${keys}.outside`, { name: nameOf(active.id) })
          : t(`${keys}.over`, { name: nameOf(active.id), overName: nameOf(over.id) }),
      onDragEnd: ({ active, over }) =>
        over === null
          ? t(`${keys}.dropped`, { name: nameOf(active.id) })
          : t(`${keys}.droppedOn`, { name: nameOf(active.id), overName: nameOf(over.id) }),
      onDragCancel: ({ active }) => t(`${keys}.cancel`, { name: nameOf(active.id) }),
    },
    instructions: {
      draggable: t(taskInstructionsKey(kind, precisePointer)),
    },
  }
}
