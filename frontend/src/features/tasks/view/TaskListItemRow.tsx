import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { formatListTaskDue } from '../due/dueFormat'
import { TaskRow } from '../rows/TaskRow'
import type { TaskRowToggle } from '../rows/TaskRow'
import { TaskRowState } from '../rows/taskRowState'
import { TaskRowMenu } from './TaskRowMenu'

interface TaskListItemRowProps {
  readonly task: TaskResponse
  readonly today: string
  readonly pending: boolean
  readonly onToggle: (task: TaskResponse, completed: boolean) => void
  readonly onOpen: (task: TaskResponse) => void
  readonly onDelete: (task: TaskResponse) => void
}

function rowToggle(
  task: TaskResponse,
  pending: boolean,
  completed: boolean,
  onToggle: (task: TaskResponse, completed: boolean) => void,
): TaskRowToggle | null {
  if (task.recurrence !== undefined && task.recurrence !== null) {
    return null
  }
  return {
    pending,
    onToggle: () => {
      onToggle(task, !completed)
    },
  }
}

/**
 * A row on the list screen. A repeating task is a series: the API completes its
 * occurrences, so the row shows the repeat mark and keeps no completion box
 * (spec 6). The menu offers the one action of this stage, "Usuń"; the title
 * opens the same editor as on Today.
 */
export function TaskListItemRow({
  task,
  today,
  pending,
  onToggle,
  onOpen,
  onDelete,
}: TaskListItemRowProps): ReactElement {
  const { i18n } = useTranslation()
  const completed = task.completedAt !== undefined && task.completedAt !== null
  return (
    <TaskRow
      task={task}
      meta={formatListTaskDue(task, today, i18n.language)}
      overdue={task.overdue}
      state={completed ? TaskRowState.COMPLETED : TaskRowState.OPEN}
      toggle={rowToggle(task, pending, completed, onToggle)}
      action={
        <TaskRowMenu
          title={task.title}
          onDelete={() => {
            onDelete(task)
          }}
        />
      }
      onOpen={() => {
        onOpen(task)
      }}
    />
  )
}
