import { useRef, useState } from 'react'
import { useMoveKanbanCard } from './api/kanban.queries'
import type { CardMoveIntent } from './model'

type UpdateOrder = (intent: CardMoveIntent) => (() => void) | undefined

export interface KanbanMoveModel {
  readonly request: (intent: CardMoveIntent) => void
  readonly retry: () => void
  readonly failure: boolean
  readonly pending: boolean
}

function sameIntent(left: CardMoveIntent, right: CardMoveIntent): boolean {
  return (
    left.taskId === right.taskId &&
    left.columnId === right.columnId &&
    left.targetPosition === right.targetPosition
  )
}

/**
 * Keeps the failed drop as data, so the alert retries exactly the move that
 * failed. A newer move of the same card, or a card that left the board
 * (deleted, completed), clears the stale alert.
 */
export function useKanbanMove(taskIds: ReadonlySet<string>, update: UpdateOrder): KanbanMoveModel {
  const mutation = useMoveKanbanCard(update)
  const [failure, setFailure] = useState<CardMoveIntent | null>(null)
  const inFlight = useRef(false)
  const run = (intent: CardMoveIntent, clearPrevious: boolean): void => {
    if (inFlight.current) {
      return
    }

    inFlight.current = true
    if (clearPrevious) {
      setFailure((current) =>
        current !== null && current.taskId === intent.taskId ? null : current,
      )
    }

    mutation.mutate(intent, {
      onSuccess: () => {
        setFailure((current) => (current !== null && sameIntent(current, intent) ? null : current))
      },
      onError: () => {
        setFailure(intent)
      },
      onSettled: () => {
        inFlight.current = false
      },
    })
  }

  return {
    request: (intent) => {
      run(intent, true)
    },
    retry: () => {
      if (failure !== null && taskIds.has(failure.taskId)) {
        run(failure, false)
      }
    },
    failure: failure !== null && taskIds.has(failure.taskId),
    pending: mutation.isPending,
  }
}
