import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { formatTaskDue } from '../due/dueFormat'
import { useTaskRowTag } from '../view/useTaskRowTag'
import { TaskDeleteMenu } from './TaskDeleteMenu'
import { TaskRow } from './TaskRow'
import type { TaskRowDrag } from './TaskRow'
import { TaskRowMetaLine } from './TaskRowMetaLine'
import { TaskRowState } from './taskRowState'

interface TaskItemRowProps {
  readonly task: TaskResponse
  readonly today: string
  /** Marks a task that has no date, shown on Today. */
  readonly noDateMark?: boolean
  readonly drag?: TaskRowDrag
  readonly pending: boolean
  readonly onToggle: (task: TaskResponse, completed: boolean) => void
  readonly onOpen: (task: TaskResponse) => void
  readonly onDelete: (task: TaskResponse) => void
}

/** A task row wired to the completion mutation of its screen. */
export function TaskItemRow({
  task,
  today,
  noDateMark = false,
  drag,
  pending,
  onToggle,
  onOpen,
  onDelete,
}: TaskItemRowProps): ReactElement {
  const { i18n } = useTranslation()
  const completed = task.completedAt !== undefined && task.completedAt !== null
  const due = formatTaskDue(task, today, i18n.language)
  const tag = useTaskRowTag(task.tagIds)

  return (
    <TaskRow
      task={task}
      meta={
        due === null && tag === null && !noDateMark ? null : (
          <TaskRowMetaLine due={due} tag={tag} noDate={noDateMark} />
        )
      }
      overdue={task.overdue}
      state={completed ? TaskRowState.COMPLETED : TaskRowState.OPEN}
      drag={drag}
      action={<TaskDeleteMenu task={task} onDelete={onDelete} />}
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
