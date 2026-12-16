import { DndContext, closestCenter } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { ReactElement, ReactNode } from 'react'
import type { RowsDragModel } from './useRowsDrag'

interface DayDragAreaProps {
  readonly drag: RowsDragModel
  readonly ids: string[]
  readonly children: ReactNode
}

/** The drag context of one day group; it wraps the card, so the list keeps only rows. */
export function DayDragArea({ drag, ids, children }: DayDragAreaProps): ReactElement {
  return (
    <DndContext
      sensors={drag.sensors}
      collisionDetection={closestCenter}
      onDragEnd={drag.onDragEnd}
      accessibility={{
        announcements: drag.announcements,
        screenReaderInstructions: drag.instructions,
      }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  )
}
