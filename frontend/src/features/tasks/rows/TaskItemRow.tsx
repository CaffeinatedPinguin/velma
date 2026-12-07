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
}

/** A task row wired to the completion mutation of its screen. */
export function TaskItemRow({ task, today, pending, onToggle }: TaskItemRowProps): ReactElement {
  const { i18n } = useTranslation()
  const completed = task.completedAt !== undefined && task.completedAt !== null
  return (
    <TaskRow
      title={task.title}
      meta={formatTaskDue(task, today, i18n.language)}
      overdue={task.overdue}
      priority={task.priority}
      recurrence={task.recurrence ?? null}
      state={completed ? TaskRowState.COMPLETED : TaskRowState.OPEN}
      toggle={{
        pending,
        onToggle: () => {
          onToggle(task, !completed)
        },
      }}
    />
  )
}
