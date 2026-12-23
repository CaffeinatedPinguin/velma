import { operationPath, serverClient } from '../../../shared/api'
import type {
  CreateTaskListResponse,
  PageResponseTaskListResponse,
  TaskListArchiveRequest,
  TaskListPositionRequest,
  TaskListRequest,
  TaskListResponse,
  UpdateTaskListResponse,
} from '../../../shared/api/generated/types'
import { TASK_LIST_PAGE_SIZE } from '../model'

const TASK_LISTS_PATH = operationPath('getTaskLists', {})

export interface UpdateTaskListInput {
  readonly id: string
  readonly request: TaskListRequest
}

export interface ArchiveTaskListInput {
  readonly id: string
  readonly archived: boolean
}

export interface MoveTaskListInput {
  readonly id: string
  readonly targetPosition: number
}

async function listTaskListPage(
  archived: boolean,
  page: number,
): Promise<PageResponseTaskListResponse> {
  const params = { page, size: TASK_LIST_PAGE_SIZE, archived }
  const response = await serverClient.get<PageResponseTaskListResponse>(TASK_LISTS_PATH, { params })

  return response.data
}

/** Loads every page; the server keeps the catalog order by position. */
export async function listTaskLists(archived: boolean): Promise<TaskListResponse[]> {
  const first = await listTaskListPage(archived, 0)
  const lists = [...first.items]

  for (let page = 1; page < first.totalPages; page += 1) {
    const next = await listTaskListPage(archived, page)

    lists.push(...next.items)
  }

  return lists
}

export async function getTaskList(id: string): Promise<TaskListResponse> {
  const response = await serverClient.get<TaskListResponse>(operationPath('getTaskList', { id }))

  return response.data
}

export async function createTaskList(request: TaskListRequest): Promise<CreateTaskListResponse> {
  const response = await serverClient.post<CreateTaskListResponse>(TASK_LISTS_PATH, request)

  return response.data
}

export async function updateTaskList(input: UpdateTaskListInput): Promise<UpdateTaskListResponse> {
  const response = await serverClient.put<UpdateTaskListResponse>(
    operationPath('updateTaskList', { id: input.id }),
    input.request,
  )

  return response.data
}

export async function deleteTaskList(id: string): Promise<void> {
  await serverClient.delete<unknown>(operationPath('deleteTaskList', { id }))
}

export async function archiveTaskList(input: ArchiveTaskListInput): Promise<TaskListResponse> {
  const request: TaskListArchiveRequest = { archived: input.archived }
  const response = await serverClient.patch<TaskListResponse>(
    operationPath('archiveTaskList', { id: input.id }),
    request,
  )

  return response.data
}

export async function moveTaskList(input: MoveTaskListInput): Promise<TaskListResponse[]> {
  const request: TaskListPositionRequest = { targetPosition: input.targetPosition }
  const response = await serverClient.put<TaskListResponse[]>(
    operationPath('moveTaskList', { id: input.id }),
    request,
  )

  return response.data
}
