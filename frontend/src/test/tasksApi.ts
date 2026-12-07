import type {
  CreateTaskRequest,
  GetTasksQuery,
  PageResponseTaskResponse,
  TaskOccurrenceResponse,
  TaskResponse,
} from '../shared/api/generated/types'
import { OccurrenceStatus } from '../shared/api/generated/enums'
import { apiKey } from './apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from './apiAdapter'
import { ME_PATH, PERSON } from './taskListsApi'
import { dueDayOf } from './tasksDueDay'
export const TASKS_PATH = ['', 'api', 'v1', 'tasks'].join('/')
export const OCCURRENCES_PATH = `${TASKS_PATH}/occurrences`
export const FROZEN_NOW = '2026-12-07T12:00:00Z'
export const TODAY = '2026-12-07'
export const TOMORROW = '2026-12-08'
export const LAST_UPCOMING_DAY = '2026-12-21'
export const OVERDUE_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
export const TODAY_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
export const UPCOMING_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
export const RECURRING_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
export const CREATED_ID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'
function task(overrides: Partial<TaskResponse> & Pick<TaskResponse, 'id' | 'title'>): TaskResponse {
  return {
    description: null,
    priority: 'NONE',
    listId: null,
    kanbanColumnId: null,
    kanbanPosition: null,
    tagIds: [],
    recurrence: null,
    zone: 'Europe/Warsaw',
    startDate: null,
    endDateExclusive: null,
    startAt: null,
    endAt: null,
    dueDay: null,
    completedAt: null,
    archivedAt: null,
    overdue: false,
    reminders: [],
    ...overrides,
  }
}
export const TASK_OVERDUE = task({
  id: OVERDUE_ID,
  title: 'Wysłać fakturę',
  priority: 'HIGH',
  startAt: '2026-12-05T17:00',
  dueDay: '2026-12-05',
  overdue: true,
})
export const TASK_TODAY = task({
  id: TODAY_ID,
  title: 'Zamówić materiały',
  priority: 'LOW',
  startAt: '2026-12-07T18:00',
  dueDay: TODAY,
})
export const TASK_TOMORROW = task({
  id: UPCOMING_ID,
  title: 'Przegląd kopii',
  startAt: '2026-12-08T09:00',
  dueDay: TOMORROW,
})
export const TASK_RECURRING = task({
  id: RECURRING_ID,
  title: 'Kopia zapasowa',
  startDate: '2026-01-05',
  recurrence: 'WEEKLY',
})
export const NEXT_WEEK_ID = 'ffffffff-ffff-4fff-8fff-ffffffffffff'
export const TASK_NEXT_WEEK = task({
  id: NEXT_WEEK_ID,
  title: 'Zadanie w przyszłym tygodniu',
  startAt: '2026-12-10T09:00',
  dueDay: '2026-12-10',
})
function occurrence(date: string): TaskOccurrenceResponse {
  return { taskId: RECURRING_ID, date, status: 'OPEN', overdue: false, start: null, end: null }
}
export const OCCURRENCE_TODAY = occurrence(TODAY)
export const OCCURRENCE_TOMORROW = occurrence(TOMORROW)
export interface TaskDataset {
  readonly tasks: readonly TaskResponse[]
  readonly occurrences: readonly TaskOccurrenceResponse[]
}
export const DEFAULT_DATASET: TaskDataset = {
  tasks: [TASK_OVERDUE, TASK_TODAY, TASK_TOMORROW, TASK_RECURRING],
  occurrences: [OCCURRENCE_TODAY, OCCURRENCE_TOMORROW],
}
export function taskPage(
  items: readonly TaskResponse[],
  page = 0,
  totalPages = 1,
): PageResponseTaskResponse {
  return { items: [...items], page, size: 100, totalElements: items.length, totalPages }
}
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
function isSet(value: string | null | undefined): value is string {
  return value !== undefined && value !== null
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
  return matchesDeadline(value.dueDay, filters)
}
// The server stores a manual position the response does not carry; the fixture
// task keeps it so `sort=position` answers like the server (nulls last).
type PositionedTask = TaskResponse & { readonly position?: number }

function sortByPosition(items: readonly TaskResponse[], sort: string | undefined): TaskResponse[] {
  const [field, direction] = sort?.split(',') ?? []
  if (field !== 'position') {
    return [...items]
  }
  const ordered = [...items].sort(
    (first, second) =>
      ((first as PositionedTask).position ?? Number.MAX_SAFE_INTEGER) -
      ((second as PositionedTask).position ?? Number.MAX_SAFE_INTEGER),
  )
  return direction === 'desc' ? ordered.reverse() : ordered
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
  Object.assign(found, body)
  // The real server replaces the reminders with an empty list when the body omits them.
  found.reminders = body.reminders ?? []
  found.dueDay = dueDayOf(found)
  return { status: 200, data: found }
}
function removedTask(request: ApiRequest, store: TaskStore): ApiReply {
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
const ROUTES: readonly Route[] = [
  { method: 'GET', pattern: exactPath(ME_PATH), handle: () => ({ status: 200, data: PERSON }) },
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
    handle: (request, store) => occurrenceStatus(request, store, OccurrenceStatus.COMPLETED),
  },
  {
    method: 'DELETE',
    pattern: exactPath(OCCURRENCE_STATUS_PATH),
    handle: (request, store) => occurrenceStatus(request, store, OccurrenceStatus.OPEN),
  },
  { method: 'PUT', pattern: exactPath(`${TASKS_PATH}/${PATH_ID}`), handle: updatedTask },
  { method: 'DELETE', pattern: exactPath(`${TASKS_PATH}/${PATH_ID}`), handle: removedTask },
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
