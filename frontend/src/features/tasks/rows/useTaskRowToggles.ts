import { useRef, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import type { OccurrenceStatus } from '../../../shared/api/generated/enums'
import type { TaskOccurrenceResponse, TaskResponse } from '../../../shared/api/generated/types'
import { useToggleTaskCompletion, useToggleTaskOccurrence } from '../api/tasks.queries'

const TaskToggleKind = {
  TASK: 'task',
  OCCURRENCE: 'occurrence',
} as const

type TaskToggleKind = (typeof TaskToggleKind)[keyof typeof TaskToggleKind]

interface TaskToggleIntent {
  readonly kind: typeof TaskToggleKind.TASK
  readonly task: TaskResponse
  readonly completed: boolean
}

interface OccurrenceStatusIntent {
  readonly kind: typeof TaskToggleKind.OCCURRENCE
  readonly occurrence: TaskOccurrenceResponse
  readonly status: OccurrenceStatus
}

type ToggleIntent = TaskToggleIntent | OccurrenceStatusIntent

export interface TaskRowToggles {
  readonly toggleTask: (task: TaskResponse, completed: boolean) => void
  readonly toggleOccurrence: (occurrence: TaskOccurrenceResponse, status: OccurrenceStatus) => void
  readonly failure: boolean
  readonly pending: boolean
  readonly retry: () => void
}

/** The occurrence row identity, used as the React key of the row. */
export function occurrenceKey(occurrence: TaskOccurrenceResponse): string {
  return `${occurrence.taskId}:${occurrence.date}`
}

function sameIntent(left: ToggleIntent, right: ToggleIntent): boolean {
  if (left.kind === TaskToggleKind.TASK && right.kind === TaskToggleKind.TASK) {
    return left.task.id === right.task.id && left.completed === right.completed
  }

  if (left.kind === TaskToggleKind.OCCURRENCE && right.kind === TaskToggleKind.OCCURRENCE) {
    return (
      occurrenceKey(left.occurrence) === occurrenceKey(right.occurrence) &&
      left.status === right.status
    )
  }

  return false
}

type TaskMutation = ReturnType<typeof useToggleTaskCompletion>
type OccurrenceMutation = ReturnType<typeof useToggleTaskOccurrence>

function taskIntent(task: TaskResponse, completed: boolean): TaskToggleIntent {
  return { kind: TaskToggleKind.TASK, task, completed }
}

function occurrenceIntent(
  occurrence: TaskOccurrenceResponse,
  status: OccurrenceStatus,
): OccurrenceStatusIntent {
  return { kind: TaskToggleKind.OCCURRENCE, occurrence, status }
}

interface RunToggleOptions {
  readonly taskMutation: TaskMutation
  readonly occurrenceMutation: OccurrenceMutation
  readonly inFlight: { current: boolean }
  readonly setFailure: Dispatch<SetStateAction<ToggleIntent | null>>
}

/**
 * One row change at a time: while a request is in flight another click does
 * nothing. The failed intent is kept as data, so the alert retries exactly the
 * operation that failed, even after another row succeeds (spec 4).
 */
function runToggle(options: RunToggleOptions, intent: ToggleIntent): void {
  if (options.inFlight.current) {
    return
  }

  options.inFlight.current = true
  const settle = (): void => {
    options.inFlight.current = false
  }
  const onSuccess = (): void => {
    options.setFailure((current) =>
      current !== null && sameIntent(current, intent) ? null : current,
    )
  }
  const onError = (): void => {
    options.setFailure(intent)
  }

  if (intent.kind === TaskToggleKind.TASK) {
    options.taskMutation.mutate(
      { task: intent.task, completed: intent.completed },
      { onSuccess, onError, onSettled: settle },
    )

    return
  }

  options.occurrenceMutation.mutate(
    { occurrence: intent.occurrence, status: intent.status },
    { onSuccess, onError, onSettled: settle },
  )
}

export function useTaskRowToggles(): TaskRowToggles {
  const taskMutation = useToggleTaskCompletion()
  const occurrenceMutation = useToggleTaskOccurrence()
  const inFlight = useRef(false)
  const [failure, setFailure] = useState<ToggleIntent | null>(null)
  const run = (intent: ToggleIntent): void => {
    runToggle({ taskMutation, occurrenceMutation, inFlight, setFailure }, intent)
  }

  return {
    toggleTask: (task, completed) => {
      run(taskIntent(task, completed))
    },
    toggleOccurrence: (occurrence, status) => {
      run(occurrenceIntent(occurrence, status))
    },
    failure: failure !== null,
    pending: taskMutation.isPending || occurrenceMutation.isPending,
    retry: () => {
      if (failure !== null) {
        run(failure)
      }
    },
  }
}
