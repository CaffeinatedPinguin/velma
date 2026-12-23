import type {
  CreateTaskRequest,
  GetTasksQuery,
  TaskOccurrenceResponse,
  TaskResponse,
} from '../shared/api/generated/types'
import { OccurrenceStatus } from '../shared/api/generated/enums'
import { apiKey } from './apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from './apiAdapter'
import {
  LIST_HOME,
  LIST_WORK,
  ME_PATH,
  PERSON,
  TASK_LISTS_PATH,
  taskListPage,
} from './taskListsApi'
import { TAGS, TAGS_PATH, tagPage } from './tagsApi'
import { dueDayOf } from './tasksDueDay'
import {
  CREATED_ID,
  DEFAULT_DATASET,
  FROZEN_NOW,
  OCCURRENCES_PATH,
  TASKS_PATH,
  task,
  taskPage,
} from './tasksApiData'
import type { TaskDataset } from './tasksApiData'
import { archivedTask, movedTask, sortByPosition } from './taskPositions'
import { isSet } from './apiValues'
import { matchesCompletedWindow } from './tasksCompletedWindow'

export * from './tasksApiData'

export interface TaskStore {
  readonly tasks: TaskResponse[]
  readonly occurrences: TaskOccurrenceResponse[]
}
type ReplyOverrides = Readonly<Record<string, ApiReply | Promise<ApiReply>>>
type Handler = (request: ApiRequest, store: TaskStore) => ApiReply
interface Route {
  readonly method: string
  readonly pattern: RegExp
  readonly handle: Handler
}
const PATH_ID = '([^/]+)'

function exactPath(path: string): RegExp {
  return new RegExp(`^${path}$`)
}

// The list filters the same dueDay the response carries; a task without a day
// never matches a bounded window.
function matchesDeadline(dueDay: string | null | undefined, filters: GetTasksQuery): boolean {
  if (!isSet(filters.dueFrom) && !isSet(filters.dueTo)) {
    return true
  }

  if (dueDay === undefined || dueDay === null) {
    return false
  }

  if (isSet(filters.dueFrom) && dueDay < filters.dueFrom) {
    return false
  }

  if (isSet(filters.dueTo) && dueDay > filters.dueTo) {
    return false
  }

  return true
}

function matchesOwner(value: TaskResponse, filters: GetTasksQuery): boolean {
  if (isSet(filters.listId)) {
    return value.listId === filters.listId
  }

  return filters.inbox !== true || !isSet(value.listId)
}

function matchesState(value: TaskResponse, state: GetTasksQuery['state']): boolean {
  if (state === 'COMPLETED') {
    return isSet(value.completedAt)
  }

  if (state === 'ARCHIVED') {
    return isSet(value.archivedAt)
  }

  return state === 'ALL' || (!isSet(value.completedAt) && !isSet(value.archivedAt))
}

function matchesFilters(value: TaskResponse, filters: GetTasksQuery): boolean {
  if (!matchesOwner(value, filters) || !matchesState(value, filters.state)) {
    return false
  }

  if (filters.overdue === true && !value.overdue) {
    return false
  }

  return (
    matchesCompletedWindow(value.completedAt, filters) && matchesDeadline(value.dueDay, filters)
  )
}

function tasksPage(request: ApiRequest, store: TaskStore): ApiReply {
  const filters = request.params as GetTasksQuery
  const matching = store.tasks.filter((value) => matchesFilters(value, filters))
  const items = sortByPosition(matching, filters.sort)

  return { status: 200, data: taskPage(items, filters.page ?? 0) }
}

function occurrencesReply(request: ApiRequest, store: TaskStore): ApiReply {
  const params = request.params as { readonly from: string; readonly to: string }
  const items = store.occurrences.filter(
    (occurrence) => occurrence.date >= params.from && occurrence.date <= params.to,
  )

  return { status: 200, data: items }
}

function createdTask(request: ApiRequest, store: TaskStore): ApiReply {
  const body = JSON.parse(request.data as string) as CreateTaskRequest
  const created = task({
    id: CREATED_ID,
    title: body.title,
    listId: body.listId ?? null,
    kanbanColumnId: body.kanbanColumnId ?? null,
    startDate: body.startDate ?? null,
    reminders: body.reminders ?? [],
  })

  created.dueDay = dueDayOf(created)
  store.tasks.push(created)

  return { status: 201, data: created }
}

function taskPathParts(url: string): string[] {
  return url.slice(TASKS_PATH.length + 1).split('/')
}

// The contract answers columns with a page, never an empty 204; the plain task
// responder serves lists without kanban, so the page is empty.
function emptyColumnsPage(request: ApiRequest): ApiReply {
  const params = request.params as { readonly page?: number; readonly size?: number }

  return {
    status: 200,
    data: {
      items: [],
      page: params.page ?? 0,
      size: params.size ?? 100,
      totalElements: 0,
      totalPages: 1,
    },
  }
}

function hasSchedule(body: Partial<TaskResponse>): boolean {
  return [body.startDate, body.endDateExclusive, body.startAt, body.endAt].some(isSet)
}

// The real server rejects a zone without a schedule at the `/zone` pointer.
function zoneFailure(body: Partial<TaskResponse>): ApiReply | null {
  if (!isSet(body.zone) || hasSchedule(body)) {
    return null
  }

  return {
    status: 400,
    data: {
      status: 400,
      code: 'task_zone_invalid',
      detail: 'The task time zone is invalid.',
      params: {},
      errors: [{ pointer: '/zone', code: 'task_zone_invalid', params: {} }],
    },
  }
}

function toggleTask(request: ApiRequest, store: TaskStore, completed: boolean): ApiReply {
  const [id = ''] = taskPathParts(request.url)
  const found = store.tasks.find((value) => value.id === id)

  if (found === undefined) {
    return { status: 404, data: { code: 'task_not_found' } }
  }

  found.completedAt = completed ? FROZEN_NOW : null

  return { status: 200, data: found }
}

function updatedTask(request: ApiRequest, store: TaskStore): ApiReply {
  const [id = ''] = taskPathParts(request.url)
  const found = store.tasks.find((value) => value.id === id)

  if (found === undefined) {
    return { status: 404, data: { code: 'task_not_found' } }
  }

  const body = JSON.parse(request.data as string) as Partial<TaskResponse>
  const rejection = zoneFailure(body)

  if (rejection !== null) {
    return rejection
  }

  Object.assign(found, body)
  // The real server replaces the reminders with an empty list when the body omits them.
  found.reminders = body.reminders ?? []
  found.dueDay = dueDayOf(found)

  return { status: 200, data: found }
}

function deletedTask(request: ApiRequest, store: TaskStore): ApiReply {
  const [id = ''] = taskPathParts(request.url)
  const index = store.tasks.findIndex((value) => value.id === id)

  if (index < 0) {
    return { status: 404, data: { code: 'task_not_found' } }
  }

  store.tasks.splice(index, 1)

  return { status: 204 }
}

function occurrenceStatus(
  request: ApiRequest,
  store: TaskStore,
  status: OccurrenceStatus,
): ApiReply {
  const [taskId = '', , date = ''] = taskPathParts(request.url)
  const found = store.occurrences.find(
    (occurrence) => occurrence.taskId === taskId && occurrence.date === date,
  )

  if (found === undefined) {
    return { status: 404, data: { code: 'task_not_found' } }
  }

  found.status = status

  return status === OccurrenceStatus.OPEN ? { status: 204 } : { status: 200, data: found }
}

const OCCURRENCE_STATUS_PATH = `${TASKS_PATH}/${PATH_ID}/occurrences/${PATH_ID}/status`

// The real server stores the status from the body; the fixture must do the same,
// or a skipped occurrence would come back completed after the refetch.
function putOccurrenceStatus(request: ApiRequest, store: TaskStore): ApiReply {
  const body = JSON.parse(request.data as string) as { readonly status: OccurrenceStatus }

  return occurrenceStatus(request, store, body.status)
}

const ROUTES: readonly Route[] = [
  { method: 'GET', pattern: exactPath(ME_PATH), handle: () => ({ status: 200, data: PERSON }) },
  {
    method: 'GET',
    pattern: exactPath(TASK_LISTS_PATH),
    handle: (request) => {
      const params = request.params as { readonly archived?: boolean; readonly page?: number }
      const items = params.archived === true ? [] : [LIST_WORK, LIST_HOME]

      return { status: 200, data: taskListPage(items, params.page ?? 0) }
    },
  },
  {
    method: 'GET',
    pattern: exactPath(`${TASK_LISTS_PATH}/${PATH_ID}/kanban-columns`),
    handle: emptyColumnsPage,
  },
  {
    method: 'GET',
    pattern: exactPath(TAGS_PATH),
    handle: () => ({ status: 200, data: tagPage(TAGS) }),
  },
  { method: 'GET', pattern: exactPath(TASKS_PATH), handle: tasksPage },
  { method: 'GET', pattern: exactPath(OCCURRENCES_PATH), handle: occurrencesReply },
  { method: 'POST', pattern: exactPath(TASKS_PATH), handle: createdTask },
  {
    method: 'POST',
    pattern: exactPath(`${TASKS_PATH}/${PATH_ID}/complete`),
    handle: (request, store) => toggleTask(request, store, true),
  },
  {
    method: 'POST',
    pattern: exactPath(`${TASKS_PATH}/${PATH_ID}/reopen`),
    handle: (request, store) => toggleTask(request, store, false),
  },
  {
    method: 'PUT',
    pattern: exactPath(OCCURRENCE_STATUS_PATH),
    handle: putOccurrenceStatus,
  },
  {
    method: 'DELETE',
    pattern: exactPath(OCCURRENCE_STATUS_PATH),
    handle: (request, store) => occurrenceStatus(request, store, OccurrenceStatus.OPEN),
  },
  { method: 'PUT', pattern: exactPath(`${TASKS_PATH}/${PATH_ID}/position`), handle: movedTask },
  {
    method: 'POST',
    pattern: exactPath(`${TASKS_PATH}/${PATH_ID}/archive`),
    handle: (request, store) => archivedTask(request, store, true),
  },
  {
    method: 'POST',
    pattern: exactPath(`${TASKS_PATH}/${PATH_ID}/restore`),
    handle: (request, store) => archivedTask(request, store, false),
  },
  { method: 'PUT', pattern: exactPath(`${TASKS_PATH}/${PATH_ID}`), handle: updatedTask },
  { method: 'DELETE', pattern: exactPath(`${TASKS_PATH}/${PATH_ID}`), handle: deletedTask },
]

function dispatch(request: ApiRequest, store: TaskStore): ApiReply {
  const route = ROUTES.find(
    (candidate) => candidate.method === request.method && candidate.pattern.test(request.url),
  )

  return route === undefined ? { status: 204 } : route.handle(request, store)
}

export function seedTaskStore(dataset: TaskDataset = DEFAULT_DATASET): TaskStore {
  return {
    tasks: dataset.tasks.map((value) => ({ ...value })),
    occurrences: dataset.occurrences.map((value) => ({ ...value })),
  }
}

export function tasksResponderFor(store: TaskStore, overrides: ReplyOverrides = {}): ApiResponder {
  return (request) => overrides[apiKey(request.method, request.url)] ?? dispatch(request, store)
}

export function tasksResponder(
  dataset: TaskDataset = DEFAULT_DATASET,
  overrides: ReplyOverrides = {},
): ApiResponder {
  return tasksResponderFor(seedTaskStore(dataset), overrides)
}
