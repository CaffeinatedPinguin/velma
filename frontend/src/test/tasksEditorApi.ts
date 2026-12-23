import { startEditing } from './startEditing'
import { fireEvent, screen } from '@testing-library/react'
import type { TaskResponse } from '../shared/api/generated/types'
import type { ApiReply, ApiRequest, ApiResponder } from './apiAdapter'
import { LIST_WORK } from './taskListsApi'
import { TAG_HOME } from './tagsApi'
import { TASK_TODAY, TASKS_PATH, TODAY, TODAY_ID, tasksResponder } from './tasksApi'
import { findTodayHeading, renderTaskScreen } from './tasksScreen'

export const EDIT_TASK = {
  ...TASK_TODAY,
  listId: LIST_WORK.id,
  kanbanColumnId: 'column-1',
  tagIds: [TAG_HOME.id],
  reminders: [15],
  zone: 'Europe/Warsaw',
}

export const EDIT_DATASET = { tasks: [EDIT_TASK], occurrences: [] }

export const PUT_URL = `${TASKS_PATH}/${TODAY_ID}`

export const ZONE_TASK: TaskResponse = {
  ...TASK_TODAY,
  title: 'Zadanie ze strefą',
  startAt: null,
  startDate: TODAY,
  dueDay: TODAY,
  createdAt: '2026-12-01T08:00:00Z',
}

export const ZONE_DATASET = { tasks: [ZONE_TASK], occurrences: [] }

export const ZONE_POINTER_FAILURE = {
  status: 400,
  data: {
    status: 400,
    code: 'task_zone_invalid',
    detail: 'The task time zone is invalid.',
    params: {},
    errors: [{ pointer: '/zone', code: 'task_zone_invalid', params: {} }],
  },
} satisfies ApiReply

export async function openEditor(
  responder: ApiResponder = tasksResponder(EDIT_DATASET),
  title: string = EDIT_TASK.title,
  path?: string,
): Promise<ApiRequest[]> {
  const route = path ?? '/today'
  const requests = renderTaskScreen(route, responder)

  if (route === '/lists/inbox') {
    await screen.findByRole('heading', { level: 1, name: 'Skrzynka' })
  } else {
    await findTodayHeading()
  }

  fireEvent.click(await screen.findByRole('button', { name: title }))
  await startEditing()
  await screen.findByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })

  return requests
}

export function findPut(requests: readonly ApiRequest[]): ApiRequest | undefined {
  return requests.find((request) => request.method === 'PUT' && request.url === PUT_URL)
}

export function bodyOf(request: ApiRequest): Record<string, unknown> {
  return JSON.parse(request.data as string) as Record<string, unknown>
}

export function sentPutBody(requests: readonly ApiRequest[]): Record<string, unknown> {
  const put = findPut(requests)

  if (put === undefined) {
    throw new Error('The editor sent no PUT')
  }

  return bodyOf(put)
}
