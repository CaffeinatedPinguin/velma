import type { TaskResponse } from '../../../shared/api/generated/types'
import { useMoveTasksToToday } from '../api/tasks.queries'

export interface MoveOverdueModel {
  readonly pending: boolean
  readonly failed: boolean
  readonly move: (tasks: readonly TaskResponse[]) => void
  readonly retry: () => void
}

/** The "Przełóż na dziś" action of the overdue group, with the same intent retry. */
export function useMoveOverdue(today: string): MoveOverdueModel {
  const move = useMoveTasksToToday(today)
  return {
    pending: move.isPending,
    failed: move.isError,
    move: (tasks) => {
      move.mutate(tasks)
    },
    retry: () => {
      if (move.variables !== undefined) {
        move.mutate(move.variables)
      }
    },
  }
}
