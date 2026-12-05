import { DndContext, closestCenter } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { ReactElement } from 'react'
import type { TaskListResponse } from '../../../shared/api/generated/types'
import type { TaskListRowActions } from '../model'
import styles from '../tasks.module.css'
import { InboxRow } from './InboxRow'
import { TaskListActiveRows } from './TaskListActiveRows'
import { useListDrag } from './useListDrag'

interface TaskListRowsProps {
  readonly lists: readonly TaskListResponse[]
  readonly isPhone: boolean
  readonly precisePointer: boolean
  readonly movePending: boolean
  readonly archivePending: boolean
  readonly onCreate: () => void
  readonly actions: TaskListRowActions
  readonly onDrop: (activeId: string, overId: string) => void
}

export function TaskListRows({
  lists,
  isPhone,
  precisePointer,
  movePending,
  archivePending,
  onCreate,
  actions,
  onDrop,
}: TaskListRowsProps): ReactElement {
  const drag = useListDrag(lists, precisePointer, onDrop)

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
      <SortableContext items={lists.map((list) => list.id)} strategy={verticalListSortingStrategy}>
        <ul className={styles.list}>
          <InboxRow isPhone={isPhone} />
          <TaskListActiveRows
            lists={lists}
            isPhone={isPhone}
            precisePointer={precisePointer}
            movePending={movePending}
            archivePending={archivePending}
            onCreate={onCreate}
            actions={actions}
          />
        </ul>
      </SortableContext>
    </DndContext>
  )
}
