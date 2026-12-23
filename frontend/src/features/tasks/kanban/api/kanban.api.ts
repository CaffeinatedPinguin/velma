import { operationPath, serverClient } from '../../../../shared/api'
import type {
  KanbanCardRequest,
  KanbanColumnPositionRequest,
  KanbanColumnRequest,
  KanbanColumnResponse,
  MoveKanbanCardResponse,
  MoveKanbanColumnResponse,
  PageResponseKanbanColumnResponse,
  PageResponseTagResponse,
  TagResponse,
} from '../../../../shared/api/generated/types'
import { KANBAN_COLUMN_PAGE_SIZE, KANBAN_TAG_PAGE_SIZE } from '../model'

export interface RenameKanbanColumnInput {
  readonly listId: string
  readonly columnId: string
  readonly request: KanbanColumnRequest
}

export interface MoveKanbanColumnInput {
  readonly listId: string
  readonly columnId: string
  readonly targetPosition: number
}

export interface MoveKanbanCardInput {
  readonly taskId: string
  readonly request: KanbanCardRequest
}

async function fetchColumnPage(
  listId: string,
  page: number,
): Promise<PageResponseKanbanColumnResponse> {
  const params = { page, size: KANBAN_COLUMN_PAGE_SIZE }
  const path = operationPath('getKanbanColumns', { listId })
  const response = await serverClient.get<PageResponseKanbanColumnResponse>(path, { params })

  return response.data
}

/** Loads every page; the server keeps the dense position order. */
export async function listKanbanColumns(listId: string): Promise<KanbanColumnResponse[]> {
  const first = await fetchColumnPage(listId, 0)
  const columns = [...first.items]

  for (let page = 1; page < first.totalPages; page += 1) {
    const next = await fetchColumnPage(listId, page)

    columns.push(...next.items)
  }

  return columns
}

async function fetchTagPage(page: number): Promise<PageResponseTagResponse> {
  const params = { page, size: KANBAN_TAG_PAGE_SIZE }
  const response = await serverClient.get<PageResponseTagResponse | null>(
    operationPath('getTags', {}),
    { params },
  )

  return (
    response.data ?? {
      items: [],
      page,
      size: KANBAN_TAG_PAGE_SIZE,
      totalElements: 0,
      totalPages: 1,
    }
  )
}

/** The card chips need tag names; the catalog is read once and walked fully. */
export async function listKanbanTags(): Promise<TagResponse[]> {
  const first = await fetchTagPage(0)
  const tags = [...first.items]

  for (let page = 1; page < first.totalPages; page += 1) {
    const next = await fetchTagPage(page)

    tags.push(...next.items)
  }

  return tags
}

export async function createKanbanColumn(
  listId: string,
  request: KanbanColumnRequest,
): Promise<KanbanColumnResponse> {
  const path = operationPath('createKanbanColumn', { listId })
  const response = await serverClient.post<KanbanColumnResponse>(path, request)

  return response.data
}

export async function renameKanbanColumn(
  input: RenameKanbanColumnInput,
): Promise<KanbanColumnResponse> {
  const path = operationPath('updateKanbanColumn', {
    listId: input.listId,
    columnId: input.columnId,
  })
  const response = await serverClient.put<KanbanColumnResponse>(path, input.request)

  return response.data
}

export async function deleteKanbanColumn(listId: string, columnId: string): Promise<void> {
  await serverClient.delete<unknown>(operationPath('deleteKanbanColumn', { listId, columnId }))
}

export async function moveKanbanColumn(
  input: MoveKanbanColumnInput,
): Promise<MoveKanbanColumnResponse> {
  const path = operationPath('moveKanbanColumn', {
    listId: input.listId,
    columnId: input.columnId,
  })
  const request: KanbanColumnPositionRequest = { targetPosition: input.targetPosition }
  const response = await serverClient.put<MoveKanbanColumnResponse>(path, request)

  return response.data
}

export async function moveKanbanCard(input: MoveKanbanCardInput): Promise<MoveKanbanCardResponse> {
  const path = operationPath('moveKanbanCard', { id: input.taskId })
  const response = await serverClient.put<MoveKanbanCardResponse>(path, input.request)

  return response.data
}

export async function deleteKanbanCard(taskId: string): Promise<void> {
  await serverClient.delete<unknown>(operationPath('deleteTask', { id: taskId }))
}
