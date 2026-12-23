import { useState } from 'react'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { useMoveTask } from '../api/taskCommands.queries'
import type { MoveDirection } from '../model'
import { resolveTaskMove } from '../rows/taskOrder'
import type { TaskMoveIntent } from '../rows/taskOrder'

export interface TaskOrderModel {
  readonly failedMove: TaskMoveIntent | null
  readonly pending: boolean
  readonly moveTask: (task: TaskResponse, direction: MoveDirection) => void
  readonly dropTask: (activeId: string, overId: string) => void
  readonly retry: () => void
}

interface MoveCallbacks {
  readonly onSuccess: () => void
  readonly onError: () => void
}

type MoveMutation = ReturnType<typeof useMoveTask>

function sameIntent(left: TaskMoveIntent, right: TaskMoveIntent): boolean {
  if (left.kind === 'direction' && right.kind === 'direction') {
    return left.id === right.id && left.direction === right.direction
  }

  if (left.kind === 'over' && right.kind === 'over') {
    return left.id === right.id && left.overId === right.overId
  }

  return false
}

// One request at a time: until it settles the next move is disabled, so two
// positions never race. A retry resolves its intent against the rows of that
// moment, and an intent with no target stops the alert instead of looping.
function submitMove(
  move: MoveMutation,
  tasks: readonly TaskResponse[],
  intent: TaskMoveIntent,
  callbacks: MoveCallbacks,
): boolean {
  if (move.isPending) {
    return true
  }

  const targetPosition = resolveTaskMove(tasks, intent)

  if (targetPosition === null) {
    return false
  }

  move.mutate({ id: intent.id, targetPosition }, callbacks)

  return true
}

/** The manual order of the open rows on a list and in the Inbox. */
export function useTaskOrder(tasks: readonly TaskResponse[]): TaskOrderModel {
  const move = useMoveTask()
  const [failedMove, setFailedMove] = useState<TaskMoveIntent | null>(null)
  const submit = (intent: TaskMoveIntent): void => {
    const keepsIntent = submitMove(move, tasks, intent, {
      onSuccess: () => {
        setFailedMove((current) =>
          current !== null && sameIntent(current, intent) ? null : current,
        )
      },
      onError: () => {
        setFailedMove(intent)
      },
    })

    if (!keepsIntent) {
      setFailedMove(null)
    }
  }

  return {
    failedMove,
    pending: move.isPending,
    moveTask: (task, direction) => {
      submit({ kind: 'direction', id: task.id, direction })
    },
    dropTask: (activeId, overId) => {
      submit({ kind: 'over', id: activeId, overId })
    },
    retry: () => {
      if (failedMove !== null) {
        submit(failedMove)
      }
    },
  }
}
