import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { formatTaskDue } from '../due/dueFormat'
import { useTaskRowTag } from '../view/useTaskRowTag'
import { TaskRow } from './TaskRow'
import { TaskRowMetaLine } from './TaskRowMetaLine'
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
  const tag = useTaskRowTag(task.tagIds)
  return (
    <TaskRow
      task={task}
      meta={due === null && tag === null ? null : <TaskRowMetaLine due={due} tag={tag} />}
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
