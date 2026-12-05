import type { PageResponseTaskListResponse, TaskListResponse } from '../shared/api/generated/types'
import { apiKey } from './apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from './apiAdapter'

export const ME_PATH = ['', 'api', 'v1', 'me'].join('/')
export const TASK_LISTS_PATH = ['', 'api', 'v1', 'task-lists'].join('/')

export const PERSON = {
  id: '3f1d1c4e-0000-4000-8000-000000000001',
  displayName: 'Anna',
  loginMethod: 'LOCAL',
  timeZone: 'Europe/Warsaw',
  language: 'PL',
}

export const LIST_WORK = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Praca',
  position: 1,
  archived: false,
} satisfies TaskListResponse

export const LIST_ARCHIVED = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Stare',
  position: 2,
  archived: true,
} satisfies TaskListResponse

export const LIST_HOME = {
  id: '33333333-3333-4333-8333-333333333333',
  name: 'Dom',
  position: 3,
  archived: false,
} satisfies TaskListResponse

export const MISSING_LIST_ID = '44444444-4444-4444-8444-444444444444'

export interface TaskListCatalog {
  readonly active: readonly TaskListResponse[]
  readonly archived: readonly TaskListResponse[]
}

export const CATALOG: TaskListCatalog = {
  active: [LIST_WORK, LIST_HOME],
  archived: [LIST_ARCHIVED],
}

export function taskListPage(
  items: readonly TaskListResponse[],
  page = 0,
  totalPages = 1,
): PageResponseTaskListResponse {
  return {
    items: [...items],
    page,
    size: 100,
    totalElements: items.length,
    totalPages,
  }
}

export function taskListPath(id: string): string {
  return `${TASK_LISTS_PATH}/${id}`
}

export function hasRequest(requests: readonly ApiRequest[], method: string, url: string): boolean {
  return requests.some((request) => request.method === method && request.url === url)
}

export function sentBody(requests: readonly ApiRequest[], method: string): unknown {
  const request = requests.find((candidate) => candidate.method === method)
  if (request === undefined) {
    throw new Error(`Missing ${method} request`)
  }
  return JSON.parse(request.data as string)
}

export interface ListPageParams {
  readonly archived?: boolean
  readonly page?: number
}

export function listParams(request: ApiRequest): ListPageParams {
  return request.params as ListPageParams
}

const FAILURE: ApiReply = {
  status: 500,
  data: { status: 500, code: 'internal_error', detail: '', params: {}, errors: [] },
}

export function internalFailure(): ApiReply {
  return FAILURE
}

function detailOf(catalog: TaskListCatalog, id: string): TaskListResponse | undefined {
  return [...catalog.active, ...catalog.archived].find((list) => list.id === id)
}

function pageReply(request: ApiRequest, catalog: TaskListCatalog): ApiReply {
  const params = listParams(request)
  const items = params.archived === true ? catalog.archived : catalog.active
  return { status: 200, data: taskListPage(items, params.page ?? 0) }
}

function detailReply(request: ApiRequest, catalog: TaskListCatalog): ApiReply | null {
  if (request.method !== 'GET' || !request.url.startsWith(`${TASK_LISTS_PATH}/`)) {
    return null
  }
  const id = request.url.slice(TASK_LISTS_PATH.length + 1)
  const list = detailOf(catalog, id)
  if (list === undefined) {
    return {
      status: 404,
      data: { status: 404, code: 'task_list_not_found', detail: '', params: {}, errors: [] },
    }
  }
  return { status: 200, data: list }
}

// The API is paginated per archived flag; the default fixture fits one page,
// and a test that needs several pages wraps this responder.
export function taskListsResponder(
  catalog: TaskListCatalog = CATALOG,
  overrides: Readonly<Record<string, ApiReply | Promise<ApiReply>>> = {},
): ApiResponder {
  return (request) => {
    const key = apiKey(request.method, request.url)
    const override = overrides[key]
    if (override !== undefined) {
      return override
    }
    if (key === apiKey('GET', ME_PATH)) {
      return { status: 200, data: PERSON }
    }
    if (key === apiKey('GET', TASK_LISTS_PATH)) {
      return pageReply(request, catalog)
    }
    const detail = detailReply(request, catalog)
    if (detail !== null) {
      return detail
    }
    return { status: 204 }
  }
}
