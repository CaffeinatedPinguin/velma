import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import type { DayRowContext } from './DayTaskCard'
import { TaskItemRow } from './TaskItemRow'
import { useSortableRow } from './useSortableRow'

interface SortableTaskItemRowProps {
  readonly task: TaskResponse
  readonly row: DayRowContext
  readonly precisePointer: boolean
  readonly disabled: boolean
}

/** A task row of a day view with the drag controls of the list screen. */
export function SortableTaskItemRow({
  task,
  row,
  precisePointer,
  disabled,
}: SortableTaskItemRowProps): ReactElement {
  const { t } = useTranslation()
  const sortable = useSortableRow(task, disabled)

  return (
    <TaskItemRow
      task={task}
      today={row.today}
      noDateMark={row.undated?.has(task.id) === true}
      pending={row.toggles.pending}
      onToggle={row.toggles.toggleTask}
      onOpen={row.onOpen}
      onDelete={row.onDelete}
      drag={{
        ...sortable,
        label: t('tasks.taskDragHandle', { name: task.title }),
        disabled,
        viaBody: !precisePointer,
      }}
    />
  )
}
