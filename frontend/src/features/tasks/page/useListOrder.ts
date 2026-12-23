import { useState } from 'react'
import type { TaskListResponse } from '../../../shared/api/generated/types'
import { useMoveTaskList } from '../api/taskLists.queries'
import { resolveMoveIntent } from '../model'
import type { ListMoveIntent, MoveDirection } from '../model'

export interface ListOrderModel {
  readonly failedMove: ListMoveIntent | null
  readonly pending: boolean
  readonly moveList: (list: TaskListResponse, direction: MoveDirection) => void
  readonly dropList: (activeId: string, overId: string) => void
  readonly retry: () => void
}

interface MoveCallbacks {
  readonly onSuccess: () => void
  readonly onError: () => void
}

type MoveMutation = ReturnType<typeof useMoveTaskList>

// One request at a time, and the position comes from the catalog as it is when
// the intent is submitted (a retry may see a different catalog). A missing
// target means the intent can never succeed, which the caller uses to drop the
// alert instead of leaving a retry with no way out (round 5).
function submitMove(
  move: MoveMutation,
  lists: readonly TaskListResponse[],
  intent: ListMoveIntent,
  callbacks: MoveCallbacks,
): boolean {
  if (move.isPending) {
    return true
  }

  const targetPosition = resolveMoveIntent(lists, intent)

  if (targetPosition === null) {
    return false
  }

  move.mutate({ id: intent.id, targetPosition }, callbacks)

  return true
}

// The mutation shows the new order while it is in flight and restores the last
// saved order on failure (spec 5). The retry keeps the intent, not the number.
export function useListOrder(lists: readonly TaskListResponse[]): ListOrderModel {
  const move = useMoveTaskList()
  const [failedMove, setFailedMove] = useState<ListMoveIntent | null>(null)
  const submit = (intent: ListMoveIntent): void => {
    const keepsIntent = submitMove(move, lists, intent, {
      onSuccess: () => {
        setFailedMove(null)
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
    moveList: (list, direction) => {
      submit({ kind: 'direction', id: list.id, direction })
    },
    dropList: (activeId, overId) => {
      submit({ kind: 'over', id: activeId, overId })
    },
    retry: () => {
      if (failedMove !== null) {
        submit(failedMove)
      }
    },
  }
}
