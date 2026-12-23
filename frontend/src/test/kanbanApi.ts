import type {
  KanbanCardRequest,
  KanbanColumnPositionRequest,
  KanbanColumnRequest,
  KanbanColumnResponse,
  PageResponseKanbanColumnResponse,
  TagResponse,
} from '../shared/api/generated/types'
import { apiKey } from './apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from './apiAdapter'
import { TAGS_PATH, tagResponder } from './tagsApi'
import { TASK_LISTS_PATH, taskListsResponder } from './taskListsApi'
import { seedTaskStore, tasksResponderFor, TASKS_PATH } from './tasksApi'
import type { TaskDataset, TaskStore } from './tasksApi'

export const kanbanColumnsPath = (listId: string): string =>
  `${TASK_LISTS_PATH}/${listId}/kanban-columns`
export const kanbanColumnPath = (listId: string, columnId: string): string =>
  `${kanbanColumnsPath(listId)}/${columnId}`
export const kanbanColumnPositionPath = (listId: string, columnId: string): string =>
  `${kanbanColumnPath(listId, columnId)}/position`
export const kanbanCardPath = (taskId: string): string => `${TASKS_PATH}/${taskId}/kanban-card`

export const COLUMN_TODO = {
  id: '11111111-aaaa-4aaa-8aaa-111111111111',
  name: 'Do zrobienia',
  position: 1,
} satisfies KanbanColumnResponse
export const COLUMN_DOING = {
  id: '22222222-bbbb-4bbb-8bbb-222222222222',
  name: 'W toku',
  position: 2,
} satisfies KanbanColumnResponse

export interface KanbanFixture {
  readonly listId: string
  readonly tasks: TaskDataset
  readonly columns?: readonly KanbanColumnResponse[]
  readonly tags?: readonly TagResponse[]
  readonly overrides?: Readonly<Record<string, ApiReply | Promise<ApiReply>>>
}

interface KanbanStore {
  readonly listId: string
  readonly columns: KanbanColumnResponse[]
  readonly tasks: TaskStore
  readonly tags: readonly TagResponse[]
  nextColumn: number
}

function bodyOf(request: ApiRequest): unknown {
  return JSON.parse(request.data as string) as unknown
}

function missing(resource: string): ApiReply {
  return {
    status: 404,
    data: { status: 404, code: `${resource}_not_found`, detail: '', params: {}, errors: [] },
  }
}

function columnsPage(store: KanbanStore, request: ApiRequest): ApiReply {
  const params = request.params as { readonly page?: number }
  const page: PageResponseKanbanColumnResponse = {
    items: store.columns.map((column) => ({ ...column })),
    page: params.page ?? 0,
    size: 100,
    totalElements: store.columns.length,
    totalPages: 1,
  }

  return { status: 200, data: page }
}

function createColumn(store: KanbanStore, request: ApiRequest): ApiReply {
  const requestBody = bodyOf(request) as KanbanColumnRequest
  const column: KanbanColumnResponse = {
    id: `column-${String(store.nextColumn)}`,
    name: requestBody.name.trim(),
    position: store.columns.length + 1,
  }

  store.nextColumn += 1
  store.columns.push(column)

  return { status: 201, data: column }
}

function renameColumn(store: KanbanStore, columnId: string, request: ApiRequest): ApiReply {
  const column = store.columns.find((candidate) => candidate.id === columnId)

  if (column === undefined) {
    return missing('kanban_column')
  }

  column.name = (bodyOf(request) as KanbanColumnRequest).name.trim()

  return { status: 200, data: { ...column } }
}

function renumber(columns: readonly KanbanColumnResponse[]): void {
  columns.forEach((column, index) => {
    column.position = index + 1
  })
}

/** The server moves a deleted column's tasks to "Bez kolumny". */
function deleteColumn(store: KanbanStore, columnId: string): ApiReply {
  const index = store.columns.findIndex((candidate) => candidate.id === columnId)

  if (index < 0) {
    return missing('kanban_column')
  }

  store.columns.splice(index, 1)
  renumber(store.columns)
  for (const task of store.tasks.tasks) {
    if (task.kanbanColumnId === columnId) {
      task.kanbanColumnId = null
      task.kanbanPosition = null
    }
  }

  return { status: 204 }
}

function moveColumn(store: KanbanStore, columnId: string, request: ApiRequest): ApiReply {
  const index = store.columns.findIndex((candidate) => candidate.id === columnId)
  const moving = store.columns[index]

  if (moving === undefined) {
    return missing('kanban_column')
  }

  const requestBody = bodyOf(request) as KanbanColumnPositionRequest
  const target = Math.min(Math.max(requestBody.targetPosition - 1, 0), store.columns.length - 1)

  store.columns.splice(index, 1)
  store.columns.splice(target, 0, moving)
  renumber(store.columns)

  return { status: 200, data: store.columns.map((column) => ({ ...column })) }
}

function moveCard(store: KanbanStore, taskId: string, request: ApiRequest): ApiReply {
  const task = store.tasks.tasks.find((candidate) => candidate.id === taskId)

  if (task === undefined) {
    return missing('task')
  }

  const requestBody = bodyOf(request) as KanbanCardRequest

  task.kanbanColumnId = requestBody.kanbanColumnId ?? null
  task.kanbanPosition = requestBody.targetPosition

  return { status: 200, data: { ...task } }
}

function columnsBaseRoute(store: KanbanStore, request: ApiRequest): ApiReply | null {
  if (request.method === 'GET') {
    return columnsPage(store, request)
  }

  return request.method === 'POST' ? createColumn(store, request) : null
}

function columnItemRoute(store: KanbanStore, request: ApiRequest, rest: string): ApiReply | null {
  const slash = rest.indexOf('/')

  if (slash >= 0) {
    return rest.endsWith('/position') && request.method === 'PUT'
      ? moveColumn(store, rest.slice(0, slash), request)
      : null
  }

  if (request.method === 'PUT') {
    return renameColumn(store, rest, request)
  }

  return request.method === 'DELETE' ? deleteColumn(store, rest) : null
}

function columnsRoute(store: KanbanStore, request: ApiRequest): ApiReply | null {
  const base = kanbanColumnsPath(store.listId)

  if (request.url === base) {
    return columnsBaseRoute(store, request)
  }

  if (!request.url.startsWith(`${base}/`)) {
    return null
  }

  return columnItemRoute(store, request, request.url.slice(base.length + 1))
}

function cardRoute(store: KanbanStore, request: ApiRequest): ApiReply | null {
  const suffix = '/kanban-card'

  if (
    request.method !== 'PUT' ||
    !request.url.startsWith(`${TASKS_PATH}/`) ||
    !request.url.endsWith(suffix)
  ) {
    return null
  }

  const taskId = request.url.slice(TASKS_PATH.length + 1, -suffix.length)

  return moveCard(store, taskId, request)
}

function tagsPage(store: KanbanStore, request: ApiRequest): ApiReply | Promise<ApiReply> {
  return tagResponder(store.tags)(request)
}

function createStore(fixture: KanbanFixture): KanbanStore {
  return {
    listId: fixture.listId,
    columns: (fixture.columns ?? [COLUMN_TODO, COLUMN_DOING]).map((column) => ({ ...column })),
    tasks: seedTaskStore(fixture.tasks),
    tags: fixture.tags ?? [],
    nextColumn: (fixture.columns ?? []).length + 1,
  }
}

/**
 * A fake kanban server: it keeps the column and card state between requests and
 * delegates the routes other helpers already own (lists, tasks, session).
 */
export function kanbanBoardResponder(fixture: KanbanFixture): ApiResponder {
  const store = createStore(fixture)
  const tasks = tasksResponderFor(store.tasks)
  const lists = taskListsResponder()

  return (request) => {
    const override = fixture.overrides?.[apiKey(request.method, request.url)]

    if (override !== undefined) {
      return override
    }

    const columns = columnsRoute(store, request)

    if (columns !== null) {
      return columns
    }

    const card = cardRoute(store, request)

    if (card !== null) {
      return card
    }

    if (request.method === 'GET' && request.url === TAGS_PATH) {
      return tagsPage(store, request)
    }

    return request.url.startsWith(TASKS_PATH) ? tasks(request) : lists(request)
  }
}
