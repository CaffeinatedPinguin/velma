import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { formatTaskDue } from '../due/dueFormat'
import { TaskRow } from './TaskRow'
import { TaskRowState } from './taskRowState'

interface TaskItemRowProps {
  readonly task: TaskResponse
  readonly today: string
  readonly pending: boolean
  readonly onToggle: (task: TaskResponse, completed: boolean) => void
  readonly onOpen: (task: TaskResponse) => void
}

/** A task row wired to the completion mutation of its screen. */
export function TaskItemRow({
  task,
  today,
  pending,
  onToggle,
  onOpen,
}: TaskItemRowProps): ReactElement {
  const { i18n } = useTranslation()
  const completed = task.completedAt !== undefined && task.completedAt !== null
  const due = formatTaskDue(task, today, i18n.language)
  return (
    <TaskRow
      task={task}
      meta={due === null ? null : <span>{due}</span>}
      overdue={task.overdue}
      state={completed ? TaskRowState.COMPLETED : TaskRowState.OPEN}
      toggle={{
        pending,
        onToggle: () => {
          onToggle(task, !completed)
        },
      }}
      onOpen={() => {
        onOpen(task)
      }}
    />
  )
}
