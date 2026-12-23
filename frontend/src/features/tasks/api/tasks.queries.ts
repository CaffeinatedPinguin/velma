import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  QueryClient,
  QueryKey,
  UseMutationResult,
  UseQueryOptions,
  UseQueryResult,
} from '@tanstack/react-query'
import { OccurrenceStatus } from '../../../shared/api/generated/enums'
import type {
  CreateTaskRequest,
  CreateTaskResponse,
  TagResponse,
  TaskOccurrenceResponse,
  TaskResponse,
  UpdateTaskResponse,
} from '../../../shared/api/generated/types'
import { moveTaskToToday } from '../due/dueShift'
import {
  clearTaskOccurrenceStatus,
  completeTask,
  countTasks,
  createTask,
  getTask,
  listTaskOccurrences,
  listTaskTagOptions,
  listTasks,
  reopenTask,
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

interface OccurrenceStatusInput {
  readonly occurrence: TaskOccurrenceResponse
  readonly status: OccurrenceStatus
}

export type PreviousQueries<T> = readonly (readonly [QueryKey, T[] | undefined])[]

interface TaskCompletionContext {
  readonly previous: PreviousQueries<TaskResponse>
}

interface OccurrenceContext {
  readonly previous: PreviousQueries<TaskOccurrenceResponse>
}

type OccurrenceMutationResult = TaskOccurrenceResponse | undefined

/** The outcome of a whole-group move: the rows a retry still has to send. */
export interface MoveTasksResult {
  readonly failed: readonly TaskResponse[]
}

/** One prefix for every task screen; a change invalidates the lists and the occurrences. */
export const tasksQueryKey = ['tasks'] as const
/** The task list queries; a row update patches only these, never a count or an occurrence. */
export const taskListsQueryKey = [...tasksQueryKey, 'list'] as const
const taskCountsPrefix = [...tasksQueryKey, 'count'] as const
const occurrencesPrefix = [...tasksQueryKey, 'occurrences'] as const
const tagOptionsKey = [...tasksQueryKey, 'tag-options'] as const

export const tasksByFilterQueryKey = (filters: TaskFilters) =>
  [...taskListsQueryKey, filters] as const

/** The count has its own key, so a row update never touches a cached number. */
export const tasksCountQueryKey = (filters: TaskFilters) => [...taskCountsPrefix, filters] as const

export const taskOccurrencesQueryKey = (window: TaskOccurrenceWindow) =>
  [...occurrencesPrefix, window] as const

/** One task by id; it sits under the tasks prefix, so a save or delete refreshes it too. */
export const taskQueryKey = (id: string) => [...tasksQueryKey, 'detail', id] as const

export const taskQueryOptions = (
  id: string,
): UseQueryOptions<TaskResponse, Error, TaskResponse, ReturnType<typeof taskQueryKey>> =>
  queryOptions({ queryKey: taskQueryKey(id), queryFn: () => getTask(id) })

type TasksQueryOptions = UseQueryOptions<
  TaskResponse[],
  Error,
  TaskResponse[],
  ReturnType<typeof tasksByFilterQueryKey>
>
type TasksCountQueryOptions = UseQueryOptions<
  number,
  Error,
  number,
  ReturnType<typeof tasksCountQueryKey>
>
type OccurrencesQueryOptions = UseQueryOptions<
  TaskOccurrenceResponse[],
  Error,
  TaskOccurrenceResponse[],
  ReturnType<typeof taskOccurrencesQueryKey>
>

export function tasksQueryOptions(filters: TaskFilters): TasksQueryOptions {
  return queryOptions({
    queryKey: tasksByFilterQueryKey(filters),
    queryFn: () => listTasks(filters),
  })
}

export function tasksCountQueryOptions(filters: TaskFilters): TasksCountQueryOptions {
  return queryOptions({
    queryKey: tasksCountQueryKey(filters),
    queryFn: () => countTasks(filters),
  })
}

export function taskOccurrencesQueryOptions(window: TaskOccurrenceWindow): OccurrencesQueryOptions {
  return queryOptions({
    queryKey: taskOccurrencesQueryKey(window),
    queryFn: () => listTaskOccurrences(window),
  })
}

export function useTasks(filters: TaskFilters): UseQueryResult<TaskResponse[]> {
  return useQuery(tasksQueryOptions(filters))
}

export function useTaskOccurrences(
  window: TaskOccurrenceWindow,
): UseQueryResult<TaskOccurrenceResponse[]> {
  return useQuery(taskOccurrencesQueryOptions(window))
}

export function useTaskTagOptions(): UseQueryResult<TagResponse[]> {
  return useQuery({ queryKey: tagOptionsKey, queryFn: listTaskTagOptions })
}

export function invalidateTasks(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: tasksQueryKey })
}

export function restoreQueries<T>(queryClient: QueryClient, previous: PreviousQueries<T>): void {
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
    // Do not await the refetch: the caller writes the cache and closes the editor (spec 4).
    onSuccess: () => void invalidateTasks(queryClient),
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
      await queryClient.cancelQueries({ queryKey: taskListsQueryKey })
      const previous = queryClient.getQueriesData<TaskResponse[]>({ queryKey: taskListsQueryKey })
      const completedAt = input.completed ? new Date().toISOString() : null

      queryClient.setQueriesData<TaskResponse[]>({ queryKey: taskListsQueryKey }, (tasks) =>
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

function toggleOccurrenceRequest(input: OccurrenceStatusInput): Promise<OccurrenceMutationResult> {
  const { taskId, date } = input.occurrence
  const statusInput: OccurrenceInput = { taskId, date }

  if (input.status === OccurrenceStatus.OPEN) {
    return clearTaskOccurrenceStatus(statusInput).then(() => undefined)
  }

  return setTaskOccurrenceStatus({ ...statusInput, status: input.status })
}

async function optimisticOccurrence(
  queryClient: QueryClient,
  input: OccurrenceStatusInput,
): Promise<OccurrenceContext> {
  await queryClient.cancelQueries({ queryKey: occurrencesPrefix })
  const previous = queryClient.getQueriesData<TaskOccurrenceResponse[]>({
    queryKey: occurrencesPrefix,
  })

  queryClient.setQueriesData<TaskOccurrenceResponse[]>(
    { queryKey: occurrencesPrefix },
    (occurrences) =>
      occurrences === undefined
        ? occurrences
        : withOccurrenceStatus(
            occurrences,
            input.occurrence.taskId,
            input.occurrence.date,
            input.status,
          ),
  )

  return { previous }
}

/** The occurrence row sets COMPLETED or SKIPPED, and OPEN clears the stored status (spec 2, 8). */
export function useToggleTaskOccurrence(): UseMutationResult<
  OccurrenceMutationResult,
  Error,
  OccurrenceStatusInput,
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

/**
 * Moves every overdue task of the group to the business today (spec 3). Each
 * request settles before the next one starts, so one failure does not cancel
 * the rest; the refresh runs once the whole group has finished.
 */
export function useMoveTasksToToday(
  today: string,
): UseMutationResult<MoveTasksResult, Error, readonly TaskResponse[]> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (tasks) => {
      const failed: TaskResponse[] = []

      for (const task of tasks) {
        try {
          await updateTask({ id: task.id, request: moveTaskToToday(task, today) })
        } catch {
          failed.push(task)
        }
      }

      return { failed }
    },
    onSettled: () => invalidateTasks(queryClient),
  })
}
