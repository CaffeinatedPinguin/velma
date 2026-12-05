import type { Announcements, ScreenReaderInstructions, UniqueIdentifier } from '@dnd-kit/core'
import { useTranslation } from 'react-i18next'
import type { TaskListResponse } from '../../../shared/api/generated/types'

export interface DragAnnouncements {
  readonly announcements: Announcements
  readonly instructions: ScreenReaderInstructions
}

// Screen readers hear the same moves in both languages (ADR 0008).
export function useDragAnnouncements(lists: readonly TaskListResponse[]): DragAnnouncements {
  const { t } = useTranslation()
  const nameOf = (id: UniqueIdentifier): string =>
    lists.find((list) => list.id === String(id))?.name ?? ''

  return {
    announcements: {
      onDragStart: ({ active }) => t('tasks.drag.start', { name: nameOf(active.id) }),
      onDragOver: ({ active, over }) =>
        over === null
          ? t('tasks.drag.outside', { name: nameOf(active.id) })
          : t('tasks.drag.over', { name: nameOf(active.id), overName: nameOf(over.id) }),
      onDragEnd: ({ active, over }) =>
        over === null
          ? t('tasks.drag.dropped', { name: nameOf(active.id) })
          : t('tasks.drag.droppedOn', { name: nameOf(active.id), overName: nameOf(over.id) }),
      onDragCancel: ({ active }) => t('tasks.drag.cancel', { name: nameOf(active.id) }),
    },
    instructions: { draggable: t('tasks.drag.instructions') },
  }
}
