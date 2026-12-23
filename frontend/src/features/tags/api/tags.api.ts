import { operationPath, serverClient } from '../../../shared/api'
import type {
  CreateTagResponse,
  PageResponseTagResponse,
  TagRequest,
  TagResponse,
  UpdateTagRequest,
  UpdateTagResponse,
} from '../../../shared/api/generated/types'
import { TAG_PAGE_SIZE } from '../model'

const TAGS_PATH = operationPath('getTags', {})
const CREATE_TAG_PATH = operationPath('createTag', {})

export interface UpdateTagInput {
  readonly id: string
  readonly request: UpdateTagRequest
}

async function listTagPage(page: number): Promise<PageResponseTagResponse> {
  const params = { page, size: TAG_PAGE_SIZE }
  const response = await serverClient.get<PageResponseTagResponse>(TAGS_PATH, { params })

  return response.data
}

/** Loads every page; the server keeps the order (name, case-insensitive). */
export async function listTagCatalog(): Promise<TagResponse[]> {
  const first = await listTagPage(0)
  const tags = [...first.items]

  for (let page = 1; page < first.totalPages; page += 1) {
    const next = await listTagPage(page)

    tags.push(...next.items)
  }

  return tags
}

export async function createTag(request: TagRequest): Promise<CreateTagResponse> {
  const response = await serverClient.post<CreateTagResponse>(CREATE_TAG_PATH, request)

  return response.data
}

export async function updateTag(input: UpdateTagInput): Promise<UpdateTagResponse> {
  const path = operationPath('updateTag', { id: input.id })
  const response = await serverClient.put<UpdateTagResponse>(path, input.request)

  return response.data
}

export async function deleteTag(id: string): Promise<void> {
  await serverClient.delete<unknown>(operationPath('deleteTag', { id }))
}
