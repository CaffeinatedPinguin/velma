import type { TFunction } from 'i18next'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskOccurrenceResponse, TaskResponse } from '../../../shared/api/generated/types'
import { OccurrenceStatus } from '../../../shared/api/generated/enums'
import type { TaskListMenuItem } from '../model'
import { TaskRowMenu } from '../view/TaskRowMenu'
import { TaskRow } from './TaskRow'
import { TaskRowState } from './taskRowState'

interface TaskOccurrenceItemRowProps {
  readonly occurrence: TaskOccurrenceResponse
  readonly task: TaskResponse
  readonly pending: boolean
  readonly onToggle: (occurrence: TaskOccurrenceResponse, status: OccurrenceStatus) => void
  readonly onOpen: (task: TaskResponse) => void
  readonly onDelete: (task: TaskResponse) => void
}

function rowState(status: OccurrenceStatus): TaskRowState {
  if (status === OccurrenceStatus.COMPLETED) {
    return TaskRowState.COMPLETED
  }

  if (status === OccurrenceStatus.SKIPPED) {
    return TaskRowState.SKIPPED
  }

  return TaskRowState.OPEN
}

interface OccurrenceMenuOptions extends Omit<TaskOccurrenceItemRowProps, 'onOpen'> {
  readonly t: TFunction
  readonly open: boolean
}

function occurrenceMenuItems({
  t,
  open,
  pending,
  task,
  occurrence,
  onToggle,
  onDelete,
}: OccurrenceMenuOptions): TaskListMenuItem[] {
  return [
    {
      key: 'skip',
      label: open ? t('tasks.row.skip') : t('tasks.row.undo'),
      disabled: pending,
      danger: false,
      onSelect: () => {
        onToggle(occurrence, open ? OccurrenceStatus.SKIPPED : OccurrenceStatus.OPEN)
      },
    },
    {
      key: 'delete',
      label: t('tasks.row.delete'),
      disabled: false,
      danger: true,
      onSelect: () => {
        onDelete(task)
      },
    },
  ]
}

/**
 * A row of a repeating task occurrence. Ticking an open one sets COMPLETED,
 * unticking a completed or skipped one clears the stored status. The row menu
 * skips an open occurrence, undoes a completed or skipped one and deletes the task.
 */
export function TaskOccurrenceItemRow({
  occurrence,
  task,
  pending,
  onToggle,
  onOpen,
  onDelete,
}: TaskOccurrenceItemRowProps): ReactElement {
  const { t } = useTranslation()
  const state = rowState(occurrence.status)
  const open = state === TaskRowState.OPEN
  const items = occurrenceMenuItems({ t, open, pending, task, occurrence, onToggle, onDelete })

  return (
    <TaskRow
      task={task}
      meta={null}
      overdue={occurrence.overdue}
      state={state}
      toggle={{
        pending,
        onToggle: () => {
          onToggle(occurrence, open ? OccurrenceStatus.COMPLETED : OccurrenceStatus.OPEN)
        },
      }}
      action={<TaskRowMenu label={t('tasks.row.menu', { title: task.title })} items={items} />}
      onOpen={() => {
        onOpen(task)
      }}
    />
  )
}
