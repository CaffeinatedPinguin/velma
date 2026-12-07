import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { screenStatus } from '../api/screenStatus'
import { tasksCountQueryOptions, tasksQueryOptions, useTasks } from '../api/tasks.queries'
import type { TaskListsStatus } from '../model'
import { TASK_LIST_ORDER } from '../model'
import type { TaskRowToggles } from '../rows/useTaskRowToggles'
import { useTaskRowToggles } from '../rows/useTaskRowToggles'

/** The two screens share one view: a real list keeps the id, the Inbox asks for it by flag. */
export type TaskScreenFilter = { readonly listId: string } | { readonly inbox: true }

export interface TaskScreenModel {
  readonly status: TaskListsStatus
  readonly open: readonly TaskResponse[]
  readonly completed: readonly TaskResponse[]
  readonly completedStatus: TaskListsStatus
  /** The number of completed tasks, or null while the small count request is pending. */
  readonly completedTotal: number | null
  readonly completedShown: boolean
  readonly toggles: TaskRowToggles
  readonly retryOpen: () => void
  readonly retryCompleted: () => void
  readonly showCompleted: () => void
  readonly hideCompleted: () => void
}

/**
 * The open card loads at once; the collapsed "Ukończone" header reads only the
 * total from one tiny page, and the rows themselves arrive after the expansion.
 * The same prefix invalidation refreshes all three queries.
 */
export function useTaskScreenModel(filter: TaskScreenFilter): TaskScreenModel {
  const open = useTasks({ state: 'OPEN', sort: TASK_LIST_ORDER, ...filter })
  const [completedShown, setCompletedShown] = useState(false)
  const completed = useQuery({
    ...tasksQueryOptions({ state: 'COMPLETED', ...filter }),
    enabled: completedShown,
  })
  const completedCount = useQuery(tasksCountQueryOptions({ state: 'COMPLETED', ...filter }))
  const toggles = useTaskRowToggles()
  const shownTotal = completedShown && completed.data !== undefined ? completed.data.length : null

  return {
    status: screenStatus([open]),
    open: open.data ?? [],
    completed: completed.data ?? [],
    completedStatus: screenStatus([completed]),
    completedTotal: shownTotal ?? completedCount.data ?? null,
    completedShown,
    toggles,
    retryOpen: () => {
      void open.refetch()
    },
    retryCompleted: () => {
      void completed.refetch()
    },
    showCompleted: () => {
      setCompletedShown(true)
    },
    hideCompleted: () => {
      setCompletedShown(false)
    },
  }
}
