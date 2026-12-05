import { TASK_LIST_REQUEST_NAME_MAX_LENGTH } from '../../shared/api/generated/limits'
import type { TaskListResponse } from '../../shared/api/generated/types'

/** The API page size cap; every list load walks all pages. */
export const TASK_LIST_PAGE_SIZE = 100

/** The same mobile breakpoint the application shell uses (ADR 0008). */
export { MOBILE_QUERY } from '../../shared/ui/tokens'

/** Only a precise pointer drags a row by its handle; a touch drags by holding it (ADR 0008). */
export const PRECISE_POINTER_QUERY = '(hover: hover) and (pointer: fine)'

/** A hold on a row starts a drag, while a shorter press stays a tap or a scroll. */
export const TOUCH_DRAG_DELAY_MS = 250
export const TOUCH_DRAG_TOLERANCE_PX = 8

/** A pointer must travel this far before the handle starts a drag instead of a click. */
export const POINTER_DRAG_DISTANCE_PX = 4

export const TaskListsStatus = {
  LOADING: 'loading',
  ERROR: 'error',
  READY: 'ready',
} as const

export type TaskListsStatus = (typeof TaskListsStatus)[keyof typeof TaskListsStatus]

export const MoveDirection = {
  UP: 'up',
  DOWN: 'down',
} as const

export type MoveDirection = (typeof MoveDirection)[keyof typeof MoveDirection]

const TASK_LIST_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** A route parameter that cannot be a list id never reaches the API. */
export function isTaskListId(value: string): boolean {
  return TASK_LIST_ID.test(value)
}

/** The server trims the edges; validation and the request body normalise the same way. */
export function normalizeTaskListName(name: string): string {
  return name.trim()
}

/** Returns the translation key of the first name rule that fails, or null. */
export function validateTaskListName(name: string): string | null {
  const normalized = normalizeTaskListName(name)
  // The server counts code points, not UTF-16 units (TaskListNames.isValid).
  const length = Array.from(normalized).length
  if (length === 0) {
    return 'name_required'
  }
  if (length > TASK_LIST_REQUEST_NAME_MAX_LENGTH) {
    return 'name_too_long'
  }
  return null
}

/**
 * The API takes the 1-based position in the whole catalog, archived rows
 * included, so any reorder takes the position of the list whose place it takes
 * (spec 5). The menu and a drop both read the rule from here.
 */
export function targetPositionAt(lists: readonly TaskListResponse[], at: number): number | null {
  return lists[at]?.position ?? null
}

/** Null means the row is on the edge of the active catalog. */
export function moveTargetPosition(
  lists: readonly TaskListResponse[],
  listId: string,
  direction: MoveDirection,
): number | null {
  const index = lists.findIndex((list) => list.id === listId)
  if (index < 0) {
    return null
  }
  const step = direction === MoveDirection.UP ? -1 : 1
  return targetPositionAt(lists, index + step)
}

/**
 * The intent behind a move, kept instead of a number: a retry takes the
 * position again from the catalog as it is at that moment (spec 5).
 */
export type ListMoveIntent =
  | { readonly kind: 'direction'; readonly id: string; readonly direction: MoveDirection }
  | { readonly kind: 'over'; readonly id: string; readonly overId: string }

/** The one place that turns a move intent into the position the API takes. */
export function resolveMoveIntent(
  lists: readonly TaskListResponse[],
  intent: ListMoveIntent,
): number | null {
  if (intent.kind === 'direction') {
    return moveTargetPosition(lists, intent.id, intent.direction)
  }
  const overIndex = lists.findIndex((list) => list.id === intent.overId)
  if (overIndex < 0) {
    return null
  }
  return targetPositionAt(lists, overIndex)
}

/** The order the page shows while the position request is in flight. */
export function reorderToPosition(
  lists: readonly TaskListResponse[],
  listId: string,
  targetPosition: number,
): TaskListResponse[] {
  const from = lists.findIndex((list) => list.id === listId)
  const to = lists.findIndex((list) => list.position === targetPosition)
  if (from < 0 || to < 0 || from === to) {
    return [...lists]
  }
  const next = [...lists]
  const [moved] = next.splice(from, 1)
  if (moved !== undefined) {
    next.splice(to, 0, moved)
  }
  return next
}

export interface TaskListFormValues {
  readonly name: string
}

export interface TaskListRowActions {
  readonly onRename: (list: TaskListResponse) => void
  readonly onMoveUp: (list: TaskListResponse) => void
  readonly onMoveDown: (list: TaskListResponse) => void
  readonly onArchive: (list: TaskListResponse) => void
  readonly onDelete: (list: TaskListResponse) => void
}

/** The display switches the card needs, kept together to stay under the prop limit. */
export interface TaskListCardView {
  readonly isPhone: boolean
  readonly precisePointer: boolean
  readonly movePending: boolean
  readonly archivePending: boolean
}

/** The data every row presentation (desktop or touch) renders the same way. */
export interface TaskListRowProps {
  readonly list: TaskListResponse
  readonly isFirst: boolean
  readonly isLast: boolean
  readonly isPhone: boolean
  readonly movePending: boolean
  readonly archivePending: boolean
  readonly actions: TaskListRowActions
}

export interface ArchivedListActions {
  readonly onRestore: (list: TaskListResponse) => void
  readonly onDelete: (list: TaskListResponse) => void
}

export interface TaskListMenuItem {
  readonly key: string
  readonly label: string
  readonly disabled: boolean
  readonly danger: boolean
  readonly onSelect: () => void
}
