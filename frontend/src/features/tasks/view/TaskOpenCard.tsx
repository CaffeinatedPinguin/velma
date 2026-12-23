import { DndContext, closestCenter } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { DragHint } from '../rows/DragHint'
import { TaskGroupCard } from '../rows/TaskGroupCard'
import { DragKind } from '../rows/useDragAnnouncements'
import { useRowsDrag } from '../rows/useRowsDrag'
import { TaskListItemRow } from './TaskListItemRow'
import type { TaskScreenModel } from './taskScreenModel'
import type { TaskRowScreen } from './taskRowView'
import { TaskRowVariant, taskRowView } from './taskRowView'

interface TaskOpenCardProps {
  readonly model: TaskScreenModel
  readonly screen: TaskRowScreen
}

function OpenRows({ model, screen }: TaskOpenCardProps): ReactElement {
  const { t } = useTranslation()

  return (
    <TaskGroupCard
      title={t('tasks.list.open')}
      count={model.open.length}
      action={screen.precisePointer && model.open.length > 1 ? <DragHint /> : undefined}
    >
      {model.open.map((task, index) => (
        <TaskListItemRow
          key={task.id}
          task={task}
          view={taskRowView(screen, TaskRowVariant.OPEN, index, model.open.length)}
          actions={screen.actions}
          onToggle={model.toggles.toggleTask}
          onOpen={screen.onOpen}
        />
      ))}
    </TaskGroupCard>
  )
}

// The drag machinery exists on both pointers: a precise pointer gets the handle,
// a touch holds the row body. The row menu stays available either way, so
// keyboard and touch can also reorder from there (mockup).
function SortableOpenRows({ model, screen }: TaskOpenCardProps): ReactElement {
  const rows = model.open.map((task) => ({ id: task.id, name: task.title }))
  const drag = useRowsDrag(rows, screen.precisePointer, model.order.dropTask, DragKind.TASK)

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
      <SortableContext items={rows.map((row) => row.id)} strategy={verticalListSortingStrategy}>
        <OpenRows model={model} screen={screen} />
      </SortableContext>
    </DndContext>
  )
}

/** The "Otwarte" card: every open task of the list or of the Inbox, one row each. */
export function TaskOpenCard({ model, screen }: TaskOpenCardProps): ReactElement {
  return <SortableOpenRows model={model} screen={screen} />
}
