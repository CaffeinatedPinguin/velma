import { useState } from 'react'
import type { TaskOccurrenceResponse, TaskResponse } from '../../../shared/api/generated/types'
import { useToggleTaskCompletion, useToggleTaskOccurrence } from '../api/tasks.queries'

const TaskToggleKind = {
  TASK: 'task',
  OCCURRENCE: 'occurrence',
} as const

type TaskToggleKind = (typeof TaskToggleKind)[keyof typeof TaskToggleKind]
type TaskMutation = ReturnType<typeof useToggleTaskCompletion>
type OccurrenceMutation = ReturnType<typeof useToggleTaskOccurrence>
type FailureMark = (kind: TaskToggleKind | null) => void

export interface TaskRowToggles {
  readonly toggleTask: (task: TaskResponse, completed: boolean) => void
  readonly toggleOccurrence: (occurrence: TaskOccurrenceResponse, completed: boolean) => void
  readonly pendingTaskId: string | null
  readonly pendingOccurrenceKey: string | null
  readonly failure: TaskToggleKind | null
  readonly pending: boolean
  readonly retry: () => void
}

/** The occurrence row identity, used to disable only the row that is in flight. */
export function occurrenceKey(occurrence: TaskOccurrenceResponse): string {
  return `${occurrence.taskId}:${occurrence.date}`
}

function mutateTask(
  mutation: TaskMutation,
  task: TaskResponse,
  completed: boolean,
  mark: FailureMark,
): void {
  mutation.mutate(
    { task, completed },
    {
      onSuccess: () => {
        mark(null)
      },
      onError: () => {
        mark(TaskToggleKind.TASK)
      },
    },
  )
}

function mutateOccurrence(
  mutation: OccurrenceMutation,
  occurrence: TaskOccurrenceResponse,
  completed: boolean,
  mark: FailureMark,
): void {
  mutation.mutate(
    { occurrence, completed },
    {
      onSuccess: () => {
        mark(null)
      },
      onError: () => {
        mark(TaskToggleKind.OCCURRENCE)
      },
    },
  )
}

function retryToggle(
  task: TaskMutation,
  occurrence: OccurrenceMutation,
  failure: TaskToggleKind | null,
): void {
  if (failure === TaskToggleKind.TASK && task.variables !== undefined) {
    task.mutate(task.variables)
  }
  if (failure === TaskToggleKind.OCCURRENCE && occurrence.variables !== undefined) {
    occurrence.mutate(occurrence.variables)
  }
}

/**
 * One failure slot for both row mutations. A failed checkbox goes back to the
 * saved state (the query hook restores the cache) and the alert offers the same
 * intent again.
 */
export function useTaskRowToggles(): TaskRowToggles {
  const task = useToggleTaskCompletion()
  const occurrence = useToggleTaskOccurrence()
  const [failure, setFailure] = useState<TaskToggleKind | null>(null)
  return {
    toggleTask: (value, completed) => {
      mutateTask(task, value, completed, setFailure)
    },
    toggleOccurrence: (value, completed) => {
      mutateOccurrence(occurrence, value, completed, setFailure)
    },
    pendingTaskId: task.isPending ? task.variables.task.id : null,
    pendingOccurrenceKey: occurrence.isPending
      ? occurrenceKey(occurrence.variables.occurrence)
      : null,
    failure,
    pending: task.isPending || occurrence.isPending,
    retry: () => {
      retryToggle(task, occurrence, failure)
    },
  }
}
