import { operationPath, serverClient } from '../../../shared/api'
import type {
  PageResponseTagResponse,
  SearchResponse,
  TagResponse,
} from '../../../shared/api/generated/types'
import { NoteScopeKind } from '../../notes'
import { TaskSearchKind } from '../model'
import type { SearchScope } from '../model'

const SEARCH_PATH = operationPath('searchAll', {})
const TAGS_PATH = operationPath('getTags', {})
const TAG_PAGE_SIZE = 100

interface SearchParams {
  q: string
  noteInbox?: boolean
  noteListId?: string
  taskListId?: string
}

/** Each id reaches only its own module: a task list never filters notes. */
function scopeParams(scope: SearchScope): Omit<SearchParams, 'q'> {
  if (scope.kind === TaskSearchKind.LIST) {
    return { taskListId: scope.listId }
  }

  if (scope.kind === NoteScopeKind.INBOX) {
    return { noteInbox: true }
  }

  if (scope.kind === NoteScopeKind.LIST) {
    return { noteListId: scope.listId }
  }

  return {}
}

export async function searchAll(
  query: string,
  scope: SearchScope,
  signal?: AbortSignal,
): Promise<SearchResponse> {
  const params: SearchParams = { q: query.trim(), ...scopeParams(scope) }
  const config = signal === undefined ? { params } : { params, signal }
  const response = await serverClient.get<SearchResponse | null>(SEARCH_PATH, config)

  return response.data ?? { notes: [], tags: [], taskLists: [], tasks: [] }
}

async function fetchTagPage(page: number): Promise<PageResponseTagResponse | undefined> {
  const response = await serverClient.get<PageResponseTagResponse | null>(TAGS_PATH, {
    params: { page, size: TAG_PAGE_SIZE },
  })
  const data = response.data

  if (data === null || !Array.isArray(data.items)) {
    return undefined
  }

  return data
}

export async function listSearchTags(): Promise<TagResponse[]> {
  const first = await fetchTagPage(0)

  if (first === undefined) {
    return []
  }

  const tags = [...first.items]

  for (let page = 1; page < first.totalPages; page += 1) {
    const next = await fetchTagPage(page)

    if (next !== undefined) {
      tags.push(...next.items)
    }
  }

  return tags
}
