import { operationPath, serverClient } from '../../../shared/api'
import type {
  CreateTaskRequest,
  CreateTaskResponse,
  GetTasksQuery,
  ListTaskOccurrencesQuery,
  OccurrenceStatus,
  PageResponseTagResponse,
  PageResponseTaskResponse,
  SetTaskOccurrenceStatusResponse,
  TagResponse,
  TaskOccurrenceResponse,
  TaskPositionResponse,
  TaskResponse,
  UpdateTaskRequest,
  UpdateTaskResponse,
} from '../../../shared/api/generated/types'
import { TASK_COUNT_PAGE_SIZE, TASK_PAGE_SIZE } from '../model'

const TASKS_PATH = operationPath('getTasks', {})
const TAGS_PATH = operationPath('getTags', {})

/** The supported filters of the task list; a missing filter is not sent. */
export type TaskFilters = Pick<
  GetTasksQuery,
  | 'state'
  | 'dueFrom'
  | 'dueTo'
  | 'overdue'
  | 'listId'
  | 'inbox'
  | 'sort'
  | 'completedFrom'
  | 'completedTo'
>

export interface UpdateTaskInput {
  readonly id: string
  readonly request: UpdateTaskRequest
}

export interface MoveTaskInput {
  readonly id: string
  readonly targetPosition: number
}

export interface TaskOccurrenceWindow {
  readonly from: string
  readonly to: string
}

export interface OccurrenceStatusInput {
  readonly taskId: string
  readonly date: string
  readonly status: OccurrenceStatus
}

export interface OccurrenceInput {
  readonly taskId: string
  readonly date: string
}

async function fetchTaskPage(
  filters: TaskFilters,
  page: number,
  size: number = TASK_PAGE_SIZE,
): Promise<PageResponseTaskResponse> {
  const params: GetTasksQuery = { page, size, ...filters }
  const response = await serverClient.get<PageResponseTaskResponse>(TASKS_PATH, { params })

  return response.data
}

/** Loads every page of the filtered list; the server keeps the deadline order. */
export async function listTasks(filters: TaskFilters = {}): Promise<TaskResponse[]> {
  const first = await fetchTaskPage(filters, 0)
  const tasks = [...first.items]

  for (let page = 1; page < first.totalPages; page += 1) {
    const next = await fetchTaskPage(filters, page)

    tasks.push(...next.items)
  }

  return tasks
}

async function fetchTagPage(page: number): Promise<PageResponseTagResponse> {
  const response = await serverClient.get<PageResponseTagResponse>(TAGS_PATH, {
    params: { page, size: TASK_PAGE_SIZE },
  })

  return response.data
}

/**
 * The tag names of the editor. Tags belong to their own feature, so the tasks
 * editor reads the generated contract instead of importing that feature.
 */
export async function listTaskTagOptions(): Promise<TagResponse[]> {
  const first = await fetchTagPage(0)
  const tags = [...first.items]

  for (let page = 1; page < first.totalPages; page += 1) {
    const next = await fetchTagPage(page)

    tags.push(...next.items)
  }

  return tags
}

/** The total of the filtered list from one small page, without downloading its rows. */
export async function countTasks(filters: TaskFilters = {}): Promise<number> {
  const page = await fetchTaskPage(filters, 0, TASK_COUNT_PAGE_SIZE)

  return page.totalElements
}

export async function createTask(request: CreateTaskRequest): Promise<CreateTaskResponse> {
  const response = await serverClient.post<CreateTaskResponse>(
    operationPath('createTask', {}),
    request,
  )

  return response.data
}

/** One task by id, for the addressed editor (`/tasks/{id}`). */
export async function getTask(id: string): Promise<TaskResponse> {
  const response = await serverClient.get<TaskResponse>(operationPath('getTask', { id }))

  return response.data
}

export async function updateTask(input: UpdateTaskInput): Promise<UpdateTaskResponse> {
  const response = await serverClient.put<UpdateTaskResponse>(
    operationPath('updateTask', { id: input.id }),
    input.request,
  )

  return response.data
}

export async function deleteTask(id: string): Promise<void> {
  await serverClient.delete<unknown>(operationPath('deleteTask', { id }))
}

/** Moves one open task of its list or of the Inbox to a 1-based position. */
export async function moveTask(input: MoveTaskInput): Promise<TaskPositionResponse[]> {
  const response = await serverClient.put<TaskPositionResponse[]>(
    operationPath('moveTaskPosition', { id: input.id }),
    { targetPosition: input.targetPosition },
  )

  return response.data
}

export async function completeTask(id: string): Promise<TaskResponse> {
  const response = await serverClient.post<TaskResponse>(operationPath('completeTask', { id }))

  return response.data
}

export async function reopenTask(id: string): Promise<TaskResponse> {
  const response = await serverClient.post<TaskResponse>(operationPath('reopenTask', { id }))

  return response.data
}

export async function archiveTask(id: string): Promise<TaskResponse> {
  const response = await serverClient.post<TaskResponse>(operationPath('archiveTask', { id }))

  return response.data
}

export async function restoreTask(id: string): Promise<TaskResponse> {
  const response = await serverClient.post<TaskResponse>(operationPath('restoreTask', { id }))

  return response.data
}

export async function listTaskOccurrences(
  window: TaskOccurrenceWindow,
): Promise<TaskOccurrenceResponse[]> {
  const params: ListTaskOccurrencesQuery = { from: window.from, to: window.to }
  const response = await serverClient.get<TaskOccurrenceResponse[]>(
    operationPath('listTaskOccurrences', {}),
    { params },
  )

  return response.data
}

export async function setTaskOccurrenceStatus(
  input: OccurrenceStatusInput,
): Promise<SetTaskOccurrenceStatusResponse> {
  const path = operationPath('setTaskOccurrenceStatus', {
    id: input.taskId,
    date: input.date,
  })
  const response = await serverClient.put<SetTaskOccurrenceStatusResponse>(path, {
    status: input.status,
  })

  return response.data
}

export async function clearTaskOccurrenceStatus(input: OccurrenceInput): Promise<void> {
  const path = operationPath('clearTaskOccurrenceStatus', {
    id: input.taskId,
    date: input.date,
  })

  await serverClient.delete<unknown>(path)
}

/** Stores the manual order of the tasks shown for one day, whatever lists they belong to. */
export async function orderTaskDay(taskIds: readonly string[]): Promise<void> {
  await serverClient.put<unknown>(operationPath('orderTaskDay', {}), { taskIds })
}
