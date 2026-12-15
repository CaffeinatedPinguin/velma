import type {
  PageResponseTaskResponse,
  TaskOccurrenceResponse,
  TaskResponse,
} from '../shared/api/generated/types'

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

export function task(
  overrides: Partial<TaskResponse> & Pick<TaskResponse, 'id' | 'title'>,
): TaskResponse {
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
    createdAt: '2026-12-01T08:00:00Z',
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
  createdAt: '2026-12-01T08:00:00Z',
  overdue: true,
})

export const TASK_TODAY = task({
  id: TODAY_ID,
  title: 'Zamówić materiały',
  priority: 'LOW',
  startAt: '2026-12-07T18:00',
  dueDay: TODAY,
  createdAt: '2026-12-01T08:00:00Z',
})

export const TASK_TOMORROW = task({
  id: UPCOMING_ID,
  title: 'Przegląd kopii',
  startAt: '2026-12-08T09:00',
  dueDay: TOMORROW,
  createdAt: '2026-12-01T08:00:00Z',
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
  createdAt: '2026-12-01T08:00:00Z',
})

export const OCCURRENCE_TODAY: TaskOccurrenceResponse = {
  taskId: RECURRING_ID,
  date: TODAY,
  status: 'OPEN',
  overdue: false,
  start: null,
  end: null,
}

export const OCCURRENCE_TOMORROW: TaskOccurrenceResponse = {
  taskId: RECURRING_ID,
  date: TOMORROW,
  status: 'OPEN',
  overdue: false,
  start: null,
  end: null,
}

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
