import { NOTE_LIST_REQUEST_NAME_MAX_LENGTH } from '../../../shared/api/generated/limits'
import type { NoteListResponse } from '../../../shared/api/generated/types'
import { sortNoteLists } from '../model'

/** Only a precise pointer drags a row by its handle; touch holds the row (ADR 0008). */
export const PRECISE_POINTER_QUERY = '(hover: hover) and (pointer: fine)'

/** A hold on a row starts a drag, while a shorter press stays a tap or a scroll. */
export const TOUCH_DRAG_DELAY_MS = 250
export const TOUCH_DRAG_TOLERANCE_PX = 8

/** A pointer must travel this far before the handle starts a drag instead of a click. */
export const POINTER_DRAG_DISTANCE_PX = 4

export const NoteListsStatus = {
  LOADING: 'loading',
  ERROR: 'error',
  READY: 'ready',
} as const

export type NoteListsStatus = (typeof NoteListsStatus)[keyof typeof NoteListsStatus]

export const MoveDirection = {
  UP: 'up',
  DOWN: 'down',
} as const

export type MoveDirection = (typeof MoveDirection)[keyof typeof MoveDirection]

/** The server trims the edges; validation and the request body normalise the same way. */
export function normalizeNoteListName(name: string): string {
  return name.trim()
}

/** Returns the translation key of the first name rule that fails, or null. */
export function validateNoteListName(name: string): string | null {
  const normalized = normalizeNoteListName(name)
  // The server counts code points, not UTF-16 units.
  const length = Array.from(normalized).length

  if (length === 0) {
    return 'name_required'
  }

  if (length > NOTE_LIST_REQUEST_NAME_MAX_LENGTH) {
    return 'name_too_long'
  }

  return null
}

/** The lists of the same kind as the given one; a move never leaves them. */
function sameKindSorted(lists: readonly NoteListResponse[], listId: string): NoteListResponse[] {
  const encrypted = lists.find((list) => list.id === listId)?.encrypted === true

  return sortNoteLists(lists.filter((list) => list.encrypted === encrypted))
}

function targetPositionAt(lists: readonly NoteListResponse[], at: number): number | null {
  return lists[at]?.position ?? null
}

/** Null means the row is on the edge of the catalog. */
export function moveTargetPosition(
  lists: readonly NoteListResponse[],
  listId: string,
  direction: MoveDirection,
): number | null {
  const sorted = sameKindSorted(lists, listId)
  const index = sorted.findIndex((list) => list.id === listId)

  if (index < 0) {
    return null
  }

  const step = direction === MoveDirection.UP ? -1 : 1

  return targetPositionAt(sorted, index + step)
}

/**
 * The intent behind a move, kept instead of a number: a retry takes the
 * position again from the catalog as it is at that moment.
 */
export type NoteListMoveIntent =
  | { readonly kind: 'direction'; readonly id: string; readonly direction: MoveDirection }
  | { readonly kind: 'over'; readonly id: string; readonly overId: string }

/** The one place that turns a move intent into the position the API takes. */
export function resolveNoteListMoveIntent(
  lists: readonly NoteListResponse[],
  intent: NoteListMoveIntent,
): number | null {
  if (intent.kind === 'direction') {
    return moveTargetPosition(lists, intent.id, intent.direction)
  }

  const over = sameKindSorted(lists, intent.id).find((list) => list.id === intent.overId)

  return over?.position ?? null
}

/** The order the screen shows while the position request is in flight. */
export function reorderNoteListsToPosition(
  lists: readonly NoteListResponse[],
  listId: string,
  targetPosition: number,
): NoteListResponse[] {
  const sorted = sameKindSorted(lists, listId)
  const others = lists.filter((list) => !sorted.some((item) => item.id === list.id))
  const from = sorted.findIndex((list) => list.id === listId)
  const to = sorted.findIndex((list) => list.position === targetPosition)

  if (from < 0 || to < 0 || from === to) {
    return sortNoteLists(lists)
  }

  const next = [...sorted]
  const [moved] = next.splice(from, 1)

  if (moved !== undefined) {
    next.splice(to, 0, moved)
  }

  const renumbered = next.map((list, index) => ({ ...list, position: index + 1 }))

  return sortNoteLists([...others, ...renumbered])
}

export interface NoteListFormValues {
  readonly name: string
  readonly encrypted: boolean
}

export interface NoteListRowActions {
  readonly onRename: (list: NoteListResponse) => void
  readonly onMoveUp: (list: NoteListResponse) => void
  readonly onMoveDown: (list: NoteListResponse) => void
  readonly onDelete: (list: NoteListResponse) => void
}

export interface NoteListCardView {
  readonly isPhone: boolean
  readonly precisePointer: boolean
  readonly movePending: boolean
}

export interface NoteListRowProps {
  readonly list: NoteListResponse
  readonly isFirst: boolean
  readonly isLast: boolean
  readonly isPhone: boolean
  readonly movePending: boolean
  readonly actions: NoteListRowActions
}

export interface NoteListMenuItem {
  readonly key: string
  readonly label: string
  readonly disabled: boolean
  readonly danger: boolean
  readonly onSelect: () => void
}
