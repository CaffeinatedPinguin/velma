import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { formatListTaskDue } from '../due/dueFormat'
import { TaskRow } from '../rows/TaskRow'
import { TaskRowState } from '../rows/taskRowState'
import { TaskRowMenu } from './TaskRowMenu'

interface TaskListItemRowProps {
  readonly task: TaskResponse
  readonly today: string
  readonly pending: boolean
  readonly onToggle: (task: TaskResponse, completed: boolean) => void
  readonly onDelete: (task: TaskResponse) => void
}

/**
 * A row on the list screen. A repeating task is a series: the API completes its
 * occurrences, so the row shows the repeat mark and keeps no completion box
 * (spec 6). The menu offers the one action of this stage, "Usuń".
 */
export function TaskListItemRow({
  task,
  today,
  pending,
  onToggle,
  onDelete,
}: TaskListItemRowProps): ReactElement {
  const { i18n } = useTranslation()
  const completed = task.completedAt !== undefined && task.completedAt !== null
  const series = task.recurrence !== undefined && task.recurrence !== null
  return (
    <TaskRow
      title={task.title}
      meta={formatListTaskDue(task, today, i18n.language)}
      overdue={task.overdue}
      priority={task.priority}
      recurrence={task.recurrence ?? null}
      state={completed ? TaskRowState.COMPLETED : TaskRowState.OPEN}
      toggle={
        series
          ? null
          : {
              pending,
              onToggle: () => {
                onToggle(task, !completed)
              },
            }
      }
      action={
        <TaskRowMenu
          title={task.title}
          onDelete={() => {
            onDelete(task)
          }}
        />
      }
    />
  )
}
