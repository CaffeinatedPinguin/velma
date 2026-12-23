import type { TaskResponse } from '../shared/api/generated/types'
import type { ApiReply, ApiRequest } from './apiAdapter'
import { FROZEN_NOW, TASKS_PATH } from './tasksApiData'

// The server stores a manual position the response does not carry; the fixture
// task keeps it so `sort=position` answers like the server (nulls last).
export type PositionedTask = TaskResponse & { position?: number }

export interface TaskStoreLike {
  readonly tasks: TaskResponse[]
}

function positionOf(task: TaskResponse): number {
  return (task as PositionedTask).position ?? Number.MAX_SAFE_INTEGER
}

export function sortByPosition(
  items: readonly TaskResponse[],
  sort: string | undefined,
): TaskResponse[] {
  const [field, direction] = sort?.split(',') ?? []

  if (field !== 'position') {
    return [...items]
  }

  const ordered = [...items].sort((first, second) => positionOf(first) - positionOf(second))

  return direction === 'desc' ? ordered.reverse() : ordered
}

function pathId(url: string): string {
  return url.slice(TASKS_PATH.length + 1).split('/')[0] ?? ''
}

function openSiblings(store: TaskStoreLike, task: TaskResponse): TaskResponse[] {
  return sortByPosition(
    store.tasks.filter(
      (value) =>
        value.listId === task.listId && value.completedAt === null && value.archivedAt === null,
    ),
    'position,asc',
  )
}

// The server keeps the open positions dense; a move renumbers them around the
// moving row and answers with the whole ordered range.
export function movedTask(request: ApiRequest, store: TaskStoreLike): ApiReply {
  const id = pathId(request.url)
  const moving = store.tasks.find((value) => value.id === id)

  if (moving === undefined) {
    return { status: 404, data: { code: 'task_not_found' } }
  }

  const body = JSON.parse(request.data as string) as { readonly targetPosition: number }
  const ordered = openSiblings(store, moving).filter((value) => value.id !== id)
  const target = Math.min(Math.max(body.targetPosition - 1, 0), ordered.length)

  ordered.splice(target, 0, moving)
  const positions = ordered.map((value, index) => {
    const position = index + 1

    Object.assign(value, { position })

    return { id: value.id, position }
  })

  return { status: 200, data: positions }
}

export function archivedTask(
  request: ApiRequest,
  store: TaskStoreLike,
  archived: boolean,
): ApiReply {
  const found = store.tasks.find((value) => value.id === pathId(request.url))

  if (found === undefined) {
    return { status: 404, data: { code: 'task_not_found' } }
  }

  found.archivedAt = archived ? FROZEN_NOW : null

  return { status: 200, data: found }
}
