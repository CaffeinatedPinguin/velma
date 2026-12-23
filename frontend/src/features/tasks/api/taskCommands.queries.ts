import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { UseMutationResult } from '@tanstack/react-query'
import type { TaskPositionResponse, TaskResponse } from '../../../shared/api/generated/types'
import { TASK_LIST_ORDER } from '../model'
import { reorderTasks } from '../rows/taskOrder'
import { archiveTask, deleteTask, moveTask, restoreTask } from './tasks.api'
import type { MoveTaskInput, TaskFilters } from './tasks.api'
import { invalidateTasks, restoreQueries, taskListsQueryKey } from './tasks.queries'
import type { PreviousQueries } from './tasks.queries'

interface MoveTaskContext {
  readonly previous: PreviousQueries<TaskResponse>
}

/**
 * The optimistic order belongs to the screens that show the manual one. Today
 * and Upcoming sort by deadline, so a position change must leave their cache be
 * (round 3).
 */
function isManualOrderQuery(query: { readonly queryKey: readonly unknown[] }): boolean {
  const filters = query.queryKey[taskListsQueryKey.length] as TaskFilters | undefined

  return (
    filters?.sort === TASK_LIST_ORDER && (filters.listId !== undefined || filters.inbox === true)
  )
}

const manualOrderFilter = { queryKey: taskListsQueryKey, predicate: isManualOrderQuery } as const

/** A removed task leaves every list; the failed row stays and its screen offers a retry. */
export function useDeleteTask(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteTask,
    onSuccess: () => void invalidateTasks(queryClient),
  })
}

/**
 * Moves one open task of its list or of the Inbox. The screens show the new
 * order while the request is in flight and get the saved order back on failure.
 */
export function useMoveTask(): UseMutationResult<
  TaskPositionResponse[],
  Error,
  MoveTaskInput,
  MoveTaskContext
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: moveTask,
    onMutate: async (input) => {
      await queryClient.cancelQueries(manualOrderFilter)
      const previous = queryClient.getQueriesData<TaskResponse[]>(manualOrderFilter)

      queryClient.setQueriesData<TaskResponse[]>(manualOrderFilter, (tasks) =>
        tasks === undefined ? tasks : reorderTasks(tasks, input.id, input.targetPosition),
      )

      return { previous }
    },
    onError: (_error, _input, context) => {
      if (context !== undefined) {
        restoreQueries(queryClient, context.previous)
      }
    },
    onSettled: () => invalidateTasks(queryClient),
  })
}

/**
 * Archiving and restoring change the row set of every list: the settled request
 * refreshes the queries, and a failure leaves the row where it was with an alert.
 */
export function useArchiveTask(): UseMutationResult<TaskResponse, Error, string> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: archiveTask,
    onSuccess: () => invalidateTasks(queryClient),
  })
}

export function useRestoreTask(): UseMutationResult<TaskResponse, Error, string> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: restoreTask,
    onSuccess: () => invalidateTasks(queryClient),
  })
}
