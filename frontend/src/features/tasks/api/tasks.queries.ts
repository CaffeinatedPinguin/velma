import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  QueryClient,
  QueryKey,
  UseMutationResult,
  UseQueryResult,
} from '@tanstack/react-query'
import { isNotFoundException } from '../../../shared/api'
import { OccurrenceStatus } from '../../../shared/api/generated/enums'
import type {
  CreateTaskRequest,
  CreateTaskResponse,
  TaskOccurrenceResponse,
  TaskResponse,
  UpdateTaskResponse,
} from '../../../shared/api/generated/types'
import { moveTaskToToday } from '../due/dueShift'
import {
  archiveTask,
  clearTaskOccurrenceStatus,
  completeTask,
  createTask,
  listTaskOccurrences,
  listTasks,
  reopenTask,
  restoreTask,
  setTaskOccurrenceStatus,
  updateTask,
} from './tasks.api'
import type {
  OccurrenceInput,
  TaskFilters,
  TaskOccurrenceWindow,
  UpdateTaskInput,
} from './tasks.api'

interface TaskCompletionInput {
  readonly task: TaskResponse
  readonly completed: boolean
}

interface OccurrenceToggleInput {
  readonly occurrence: TaskOccurrenceResponse
  readonly completed: boolean
}

type PreviousQueries<T> = readonly (readonly [QueryKey, T[] | undefined])[]

interface TaskCompletionContext {
  readonly previous: PreviousQueries<TaskResponse>
}

interface OccurrenceContext {
  readonly previous: PreviousQueries<TaskOccurrenceResponse>
}

type OccurrenceMutationResult = TaskOccurrenceResponse | undefined

/** One prefix for every task screen; a change invalidates the lists and the occurrences. */
export const tasksQueryKey = ['tasks'] as const
const taskListsPrefix = [...tasksQueryKey, 'list'] as const
const occurrencesPrefix = [...tasksQueryKey, 'occurrences'] as const

export const tasksByFilterQueryKey = (filters: TaskFilters) =>
  [...taskListsPrefix, filters] as const

export const taskOccurrencesQueryKey = (window: TaskOccurrenceWindow) =>
  [...occurrencesPrefix, window] as const

const buildTasksQueryOptions = (filters: TaskFilters) =>
  queryOptions({
    queryKey: tasksByFilterQueryKey(filters),
    queryFn: () => listTasks(filters),
  })

const buildTaskOccurrencesQueryOptions = (window: TaskOccurrenceWindow) =>
  queryOptions({
    queryKey: taskOccurrencesQueryKey(window),
    queryFn: () => listTaskOccurrences(window),
  })

export function tasksQueryOptions(filters: TaskFilters): ReturnType<typeof buildTasksQueryOptions> {
  return buildTasksQueryOptions(filters)
}

export function taskOccurrencesQueryOptions(
  window: TaskOccurrenceWindow,
): ReturnType<typeof buildTaskOccurrencesQueryOptions> {
  return buildTaskOccurrencesQueryOptions(window)
}

export function useTasks(filters: TaskFilters): UseQueryResult<TaskResponse[]> {
  return useQuery(tasksQueryOptions(filters))
}

export function useTaskOccurrences(
  window: TaskOccurrenceWindow,
): UseQueryResult<TaskOccurrenceResponse[]> {
  return useQuery(taskOccurrencesQueryOptions(window))
}

function invalidateTasks(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: tasksQueryKey })
}

// A task changed or removed elsewhere answers 404: refreshing the list turns the
// stale row into the truth, while the screen shows the message (spec 7).
function refreshWhenMissing(queryClient: QueryClient, error: Error): void {
  if (isNotFoundException(error)) {
    void invalidateTasks(queryClient)
  }
}

function restoreQueries<T>(queryClient: QueryClient, previous: PreviousQueries<T>): void {
  for (const [key, data] of previous) {
    queryClient.setQueryData(key, data)
  }
}

function withCompletedAt(
  tasks: readonly TaskResponse[],
  id: string,
  completedAt: string | null,
): TaskResponse[] {
  return tasks.map((task) => (task.id === id ? { ...task, completedAt } : task))
}

function withOccurrenceStatus(
  occurrences: readonly TaskOccurrenceResponse[],
  taskId: string,
  date: string,
  status: OccurrenceStatus,
): TaskOccurrenceResponse[] {
  return occurrences.map((occurrence) =>
    occurrence.taskId === taskId && occurrence.date === date
      ? { ...occurrence, status }
      : occurrence,
  )
}

export function useCreateTask(): UseMutationResult<CreateTaskResponse, Error, CreateTaskRequest> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createTask,
    onSuccess: () => invalidateTasks(queryClient),
  })
}

export function useUpdateTask(): UseMutationResult<UpdateTaskResponse, Error, UpdateTaskInput> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateTask,
    onSuccess: () => invalidateTasks(queryClient),
    onError: (error) => {
      refreshWhenMissing(queryClient, error)
    },
  })
}

export function useArchiveTask(): UseMutationResult<TaskResponse, Error, string> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: archiveTask,
    onSuccess: () => invalidateTasks(queryClient),
    onError: (error) => {
      refreshWhenMissing(queryClient, error)
    },
  })
}

export function useRestoreTask(): UseMutationResult<TaskResponse, Error, string> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: restoreTask,
    onSuccess: () => invalidateTasks(queryClient),
    onError: (error) => {
      refreshWhenMissing(queryClient, error)
    },
  })
}

/**
 * Completing or reopening changes the row before the request settles; a failure
 * puts the previous cache back (spec 2). The settle always reads the server.
 */
export function useToggleTaskCompletion(): UseMutationResult<
  TaskResponse,
  Error,
  TaskCompletionInput,
  TaskCompletionContext
> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input) =>
      input.completed ? completeTask(input.task.id) : reopenTask(input.task.id),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: taskListsPrefix })
      const previous = queryClient.getQueriesData<TaskResponse[]>({ queryKey: taskListsPrefix })
      const completedAt = input.completed ? new Date().toISOString() : null
      queryClient.setQueriesData<TaskResponse[]>({ queryKey: taskListsPrefix }, (tasks) =>
        tasks === undefined ? tasks : withCompletedAt(tasks, input.task.id, completedAt),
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

function toggleOccurrenceRequest(input: OccurrenceToggleInput): Promise<OccurrenceMutationResult> {
  const { taskId, date } = input.occurrence
  const statusInput: OccurrenceInput = { taskId, date }
  if (!input.completed) {
    return clearTaskOccurrenceStatus(statusInput).then(() => undefined)
  }
  return setTaskOccurrenceStatus({
    ...statusInput,
    status: OccurrenceStatus.COMPLETED,
  })
}

async function optimisticOccurrence(
  queryClient: QueryClient,
  input: OccurrenceToggleInput,
): Promise<OccurrenceContext> {
  await queryClient.cancelQueries({ queryKey: occurrencesPrefix })
  const previous = queryClient.getQueriesData<TaskOccurrenceResponse[]>({
    queryKey: occurrencesPrefix,
  })
  const status = input.completed ? OccurrenceStatus.COMPLETED : OccurrenceStatus.OPEN
  queryClient.setQueriesData<TaskOccurrenceResponse[]>(
    { queryKey: occurrencesPrefix },
    (occurrences) =>
      occurrences === undefined
        ? occurrences
        : withOccurrenceStatus(occurrences, input.occurrence.taskId, input.occurrence.date, status),
  )
  return { previous }
}

/** The occurrence row sets COMPLETED or clears the stored status (spec 2, 8). */
export function useToggleTaskOccurrence(): UseMutationResult<
  OccurrenceMutationResult,
  Error,
  OccurrenceToggleInput,
  OccurrenceContext
> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: toggleOccurrenceRequest,
    onMutate: (input) => optimisticOccurrence(queryClient, input),
    onError: (_error, _input, context) => {
      if (context !== undefined) {
        restoreQueries(queryClient, context.previous)
      }
    },
    onSettled: () => invalidateTasks(queryClient),
  })
}

/** Moves every overdue task of the group to the business today (spec 3). */
export function useMoveTasksToToday(
  today: string,
): UseMutationResult<TaskResponse[], Error, readonly TaskResponse[]> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (tasks) =>
      Promise.all(
        tasks.map((task) => updateTask({ id: task.id, request: moveTaskToToday(task, today) })),
      ),
    onSuccess: () => invalidateTasks(queryClient),
    onError: (error) => {
      refreshWhenMissing(queryClient, error)
    },
  })
}
