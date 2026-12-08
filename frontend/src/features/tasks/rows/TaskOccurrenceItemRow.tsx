import type { ReactElement } from 'react'
import type { TaskOccurrenceResponse, TaskResponse } from '../../../shared/api/generated/types'
import { OccurrenceStatus } from '../../../shared/api/generated/enums'
import { TaskRow } from './TaskRow'
import { TaskRowState } from './taskRowState'

interface TaskOccurrenceItemRowProps {
  readonly occurrence: TaskOccurrenceResponse
  readonly task: TaskResponse
  readonly pending: boolean
  readonly onToggle: (occurrence: TaskOccurrenceResponse, completed: boolean) => void
  readonly onOpen: (task: TaskResponse) => void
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

/**
 * A row of a repeating task occurrence. Ticking an open one sets COMPLETED,
 * unticking a completed one clears the stored status, and a skipped one goes
 * back to OPEN with its own label, so no click stores COMPLETED by accident.
 */
export function TaskOccurrenceItemRow({
  occurrence,
  task,
  pending,
  onToggle,
  onOpen,
}: TaskOccurrenceItemRowProps): ReactElement {
  const state = rowState(occurrence.status)
  return (
    <TaskRow
      task={task}
      meta={null}
      overdue={occurrence.overdue}
      state={state}
      toggle={{
        pending,
        onToggle: () => {
          onToggle(occurrence, state === TaskRowState.OPEN)
        },
      }}
      onOpen={() => {
        onOpen(task)
      }}
    />
  )
}
