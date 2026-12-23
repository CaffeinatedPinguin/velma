import type { TaskResponse } from '../../../shared/api/generated/types'
import { useMoveTasksToToday } from '../api/tasks.queries'

export interface MoveOverdueModel {
  readonly pending: boolean
  readonly failed: readonly TaskResponse[]
  readonly move: (tasks: readonly TaskResponse[]) => void
  readonly retry: () => void
}

/**
 * The "Przełóż na dziś" action of the overdue group. The retry sends only the
 * rows that failed, because the mutation keeps the outcome of the group (spec 3).
 */
export function useMoveOverdue(today: string): MoveOverdueModel {
  const move = useMoveTasksToToday(today)
  const failed = move.data?.failed ?? []

  return {
    pending: move.isPending,
    failed,
    move: (tasks) => {
      if (move.isPending || tasks.length === 0) {
        return
      }

      move.mutate(tasks)
    },
    retry: () => {
      if (!move.isPending && failed.length > 0) {
        move.mutate(failed)
      }
    },
  }
}
