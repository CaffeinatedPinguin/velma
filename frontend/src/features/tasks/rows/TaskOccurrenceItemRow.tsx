import type { ReactElement } from 'react'
import type { TaskOccurrenceResponse, TaskResponse } from '../../../shared/api/generated/types'
import { OccurrenceStatus } from '../../../shared/api/generated/enums'
import { TaskRow } from './TaskRow'

interface TaskOccurrenceItemRowProps {
  readonly occurrence: TaskOccurrenceResponse
  readonly task: TaskResponse
  readonly pending: boolean
  readonly onToggle: (occurrence: TaskOccurrenceResponse, completed: boolean) => void
}

/**
 * A row of a repeating task occurrence: the completion box sets the occurrence
 * status to COMPLETED, and unticking it clears the stored status (spec 2, 8).
 */
export function TaskOccurrenceItemRow({
  occurrence,
  task,
  pending,
  onToggle,
}: TaskOccurrenceItemRowProps): ReactElement {
  const completed = occurrence.status === OccurrenceStatus.COMPLETED
  return (
    <TaskRow
      title={task.title}
      meta={null}
      overdue={occurrence.overdue}
      priority={task.priority}
      recurrence={task.recurrence ?? null}
      completed={completed}
      pending={pending}
      onToggle={() => {
        onToggle(occurrence, !completed)
      }}
    />
  )
}
