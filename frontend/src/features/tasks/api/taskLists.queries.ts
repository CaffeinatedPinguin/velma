import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { QueryClient, UseMutationResult, UseQueryResult } from '@tanstack/react-query'
import { isNotFoundException } from '../../../shared/api'
import type {
  CreateTaskListResponse,
  TaskListRequest,
  TaskListResponse,
  UpdateTaskListResponse,
} from '../../../shared/api/generated/types'
import {
  archiveTaskList,
  createTaskList,
  deleteTaskList,
  getTaskList,
  listTaskLists,
  moveTaskList,
  updateTaskList,
} from './taskLists.api'
import type { ArchiveTaskListInput, MoveTaskListInput, UpdateTaskListInput } from './taskLists.api'
import { reorderToPosition } from '../model'

interface MoveTaskListContext {
  readonly previous: TaskListResponse[] | undefined
}

/** One prefix for the navigation and the page, so every change invalidates both. */
export const taskListsQueryKey = ['task-lists'] as const
export const activeTaskListsQueryKey = [...taskListsQueryKey, 'active'] as const
export const archivedTaskListsQueryKey = [...taskListsQueryKey, 'archived'] as const

export const taskListQueryKey = (id: string) => [...taskListsQueryKey, 'detail', id] as const

/**
 * A freshly entered list serves the guard and the view from one request. The
 * short freshness is not `static`: an invalidation (a rename or a delete, also
 * from elsewhere) makes the next entry ask the server again (round 4).
 */
const TASK_LIST_DETAIL_STALE_MS = 30_000

const buildTaskListQueryOptions = (id: string) =>
  queryOptions({
    queryKey: taskListQueryKey(id),
    queryFn: () => getTaskList(id),
    staleTime: TASK_LIST_DETAIL_STALE_MS,
  })

export function taskListQueryOptions(id: string): ReturnType<typeof buildTaskListQueryOptions> {
  return buildTaskListQueryOptions(id)
}

export const activeTaskListsQueryOptions = queryOptions({
  queryKey: activeTaskListsQueryKey,
  queryFn: () => listTaskLists(false),
})

export const archivedTaskListsQueryOptions = queryOptions({
  queryKey: archivedTaskListsQueryKey,
  queryFn: () => listTaskLists(true),
})

export function useActiveTaskLists(): UseQueryResult<TaskListResponse[]> {
  return useQuery(activeTaskListsQueryOptions)
}

export function useArchivedTaskLists(): UseQueryResult<TaskListResponse[]> {
  return useQuery(archivedTaskListsQueryOptions)
}

export function useTaskList(id: string): UseQueryResult<TaskListResponse> {
  return useQuery(taskListQueryOptions(id))
}

function invalidateTaskLists(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: taskListsQueryKey })
}

// A list changed or removed elsewhere answers 404: refreshing the catalog turns
// the stale row into the truth, while the screen shows the message (spec 7).
function refreshWhenMissing(queryClient: QueryClient, error: Error): void {
  if (isNotFoundException(error)) {
    void invalidateTaskLists(queryClient)
  }
}

export function useCreateTaskList(): UseMutationResult<
  CreateTaskListResponse,
  Error,
  TaskListRequest
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createTaskList,
    onSuccess: () => invalidateTaskLists(queryClient),
  })
}

export function useUpdateTaskList(): UseMutationResult<
  UpdateTaskListResponse,
  Error,
  UpdateTaskListInput
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateTaskList,
    onSuccess: () => invalidateTaskLists(queryClient),
    onError: (error) => {
      refreshWhenMissing(queryClient, error)
    },
  })
}

export function useDeleteTaskList(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteTaskList,
    onSuccess: () => invalidateTaskLists(queryClient),
    onError: (error) => {
      refreshWhenMissing(queryClient, error)
    },
  })
}

export function useArchiveTaskList(): UseMutationResult<
  TaskListResponse,
  Error,
  ArchiveTaskListInput
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: archiveTaskList,
    onSuccess: () => invalidateTaskLists(queryClient),
    onError: (error) => {
      refreshWhenMissing(queryClient, error)
    },
  })
}

export function useMoveTaskList(): UseMutationResult<
  TaskListResponse[],
  Error,
  MoveTaskListInput,
  MoveTaskListContext
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: moveTaskList,
    // The page and the navigation read one cache: while the request is in
    // flight they show the new order, and a failure puts the last saved order
    // back (spec 5, round 3).
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: activeTaskListsQueryKey })
      const previous = queryClient.getQueryData<TaskListResponse[]>(activeTaskListsQueryKey)

      if (previous !== undefined) {
        queryClient.setQueryData(
          activeTaskListsQueryKey,
          reorderToPosition(previous, input.id, input.targetPosition),
        )
      }

      return { previous }
    },
    onError: (error, _input, context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(activeTaskListsQueryKey, context.previous)
      }

      refreshWhenMissing(queryClient, error)
    },
    onSettled: () => invalidateTaskLists(queryClient),
  })
}
