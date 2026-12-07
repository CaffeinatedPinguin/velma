import { operationPath, serverClient } from '../../../shared/api'
import type {
  CreateTaskRequest,
  CreateTaskResponse,
  GetTasksQuery,
  ListTaskOccurrencesQuery,
  OccurrenceStatus,
  PageResponseTaskResponse,
  SetTaskOccurrenceStatusResponse,
  TaskOccurrenceResponse,
  TaskResponse,
  UpdateTaskRequest,
  UpdateTaskResponse,
} from '../../../shared/api/generated/types'
import { TASK_PAGE_SIZE } from '../model'

const TASKS_PATH = operationPath('getTasks', {})

/** The supported filters of the task list; a missing filter is not sent. */
export type TaskFilters = Pick<GetTasksQuery, 'state' | 'dueFrom' | 'dueTo' | 'overdue'>

export interface UpdateTaskInput {
  readonly id: string
  readonly request: UpdateTaskRequest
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
): Promise<PageResponseTaskResponse> {
  const params: GetTasksQuery = { page, size: TASK_PAGE_SIZE, ...filters }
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

export async function createTask(request: CreateTaskRequest): Promise<CreateTaskResponse> {
  const response = await serverClient.post<CreateTaskResponse>(
    operationPath('createTask', {}),
    request,
  )
  return response.data
}

export async function updateTask(input: UpdateTaskInput): Promise<UpdateTaskResponse> {
  const response = await serverClient.put<UpdateTaskResponse>(
    operationPath('updateTask', { id: input.id }),
    input.request,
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
