import { useRef, useState } from 'react'
import { useMoveKanbanColumn } from './api/kanban.queries'
import type { MoveColumnVariables } from './api/kanban.queries'

export interface KanbanColumnMoveModel {
  readonly request: (variables: MoveColumnVariables) => void
  readonly retry: () => void
  readonly failure: boolean
  readonly pending: boolean
}

function sameMove(left: MoveColumnVariables, right: MoveColumnVariables): boolean {
  return left.columnId === right.columnId && left.targetPosition === right.targetPosition
}

/** The failed reorder is data, so the alert retries the exact same move. */
export function useKanbanColumnMove(listId: string): KanbanColumnMoveModel {
  const mutation = useMoveKanbanColumn(listId)
  const [failure, setFailure] = useState<MoveColumnVariables | null>(null)
  const inFlight = useRef(false)

  const run = (variables: MoveColumnVariables): void => {
    if (inFlight.current) {
      return
    }

    inFlight.current = true
    mutation.mutate(variables, {
      onSuccess: () => {
        setFailure((current) => (current !== null && sameMove(current, variables) ? null : current))
      },
      onError: () => {
        setFailure(variables)
      },
      onSettled: () => {
        inFlight.current = false
      },
    })
  }

  return {
    request: run,
    retry: () => {
      if (failure !== null) {
        run(failure)
      }
    },
    failure: failure !== null,
    pending: mutation.isPending,
  }
}
