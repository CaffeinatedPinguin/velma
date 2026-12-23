import type { KanbanColumnResponse, TaskResponse } from '../../../shared/api/generated/types'

/** The API page size cap; every kanban read walks all pages. */
export const KANBAN_COLUMN_PAGE_SIZE = 100

/** The tag catalog size; the card shows at most two names and a "+N" marker. */
export const KANBAN_TAG_PAGE_SIZE = 100
export const KANBAN_TAG_LIMIT = 2

/** The virtual column that holds tasks without a kanban column. */
export const NO_COLUMN_ID = 'no-column'
const DROPPABLE_PREFIX = 'column:'
const LAST_POSITION = Number.MAX_SAFE_INTEGER

export interface CardMoveIntent {
  readonly taskId: string
  readonly columnId: string | null
  readonly targetPosition: number
}

export interface BoardColumn {
  readonly id: string
  readonly name: string
  readonly position: number
  readonly system: boolean
  readonly cards: readonly TaskResponse[]
}

function columnPosition(task: TaskResponse): number {
  return task.kanbanPosition ?? LAST_POSITION
}

function compareCards(left: TaskResponse, right: TaskResponse): number {
  const byPosition = columnPosition(left) - columnPosition(right)

  return byPosition === 0 ? left.title.localeCompare(right.title) : byPosition
}

export function columnIdOf(task: TaskResponse): string | null {
  return task.kanbanColumnId ?? null
}

/** Real columns keep the server order; "Bez kolumny" always comes last. */
export function groupBoardColumns(
  columns: readonly KanbanColumnResponse[],
  tasks: readonly TaskResponse[],
  looseOrder: readonly string[],
): BoardColumn[] {
  const ordered = [...columns].sort((left, right) => left.position - right.position)
  const known = new Set(ordered.map((column) => column.id))
  const board = ordered.map((column) => ({
    id: column.id,
    name: column.name,
    position: column.position,
    system: false,
    cards: tasks.filter((task) => task.kanbanColumnId === column.id).sort(compareCards),
  }))
  const rank = new Map(looseOrder.map((id, index) => [id, index]))
  const loose = tasks
    .filter(
      (task) =>
        task.kanbanColumnId === null ||
        task.kanbanColumnId === undefined ||
        !known.has(task.kanbanColumnId),
    )
    .sort((left, right) => {
      const byRank = (rank.get(left.id) ?? LAST_POSITION) - (rank.get(right.id) ?? LAST_POSITION)

      return byRank || left.title.localeCompare(right.title)
    })

  board.push({
    id: NO_COLUMN_ID,
    name: '',
    position: ordered.length + 1,
    system: true,
    cards: loose,
  })

  return board
}

/** The API clears the position when a task leaves its real column. */
export function looseOrderAfterMove(
  columns: readonly BoardColumn[],
  move: CardMoveIntent,
): string[] {
  const loose = columns.find((column) => column.system)?.cards ?? []
  const ids = loose.map((card) => card.id).filter((id) => id !== move.taskId)

  if (move.columnId === null) {
    ids.splice(Math.max(move.targetPosition - 1, 0), 0, move.taskId)
  }

  return ids
}

export function targetPositionFor(
  columns: readonly BoardColumn[],
  columnId: string | null,
): number {
  const id = columnId ?? NO_COLUMN_ID

  return (columns.find((column) => column.id === id)?.cards.length ?? 0) + 1
}

function sortedGroups(
  tasks: readonly TaskResponse[],
  movingId: string,
): Map<string, TaskResponse[]> {
  const groups = new Map<string, TaskResponse[]>()

  for (const task of tasks) {
    if (task.id === movingId) {
      continue
    }

    const key = task.kanbanColumnId ?? NO_COLUMN_ID
    const group = groups.get(key) ?? []

    group.push(task)
    groups.set(key, group)
  }

  for (const group of groups.values()) {
    group.sort(compareCards)
  }

  return groups
}

/**
 * The cache shape a card move shows before the server answers. Every column is
 * renumbered densely, so a failed request only has to put the old array back.
 */
export function applyCardMove(
  tasks: readonly TaskResponse[],
  move: CardMoveIntent,
): TaskResponse[] {
  const moving = tasks.find((task) => task.id === move.taskId)

  if (moving === undefined) {
    return [...tasks]
  }

  const groups = sortedGroups(tasks, move.taskId)
  const targetKey = move.columnId ?? NO_COLUMN_ID
  const target = groups.get(targetKey) ?? []
  const index = Math.min(Math.max(move.targetPosition - 1, 0), target.length)

  target.splice(index, 0, { ...moving, kanbanColumnId: move.columnId })
  groups.set(targetKey, target)
  const positions = new Map<string, number>()

  for (const group of groups.values()) {
    group.forEach((task, position) => positions.set(task.id, position + 1))
  }

  return tasks.map((task) => {
    const position = positions.get(task.id)

    return {
      ...task,
      ...(task.id === move.taskId ? { kanbanColumnId: move.columnId } : {}),
      ...(position === undefined ? {} : { kanbanPosition: position }),
    }
  })
}

export function droppableId(columnId: string | null): string {
  return `${DROPPABLE_PREFIX}${columnId ?? NO_COLUMN_ID}`
}

export function isColumnDroppable(id: string): boolean {
  return id.startsWith(DROPPABLE_PREFIX)
}

function targetColumnId(overId: string): string | null {
  const suffix = overId.slice(DROPPABLE_PREFIX.length)

  return suffix === NO_COLUMN_ID ? null : suffix
}

function cardIntent(
  activeId: string,
  overId: string,
  columns: readonly BoardColumn[],
): CardMoveIntent | null {
  if (activeId === overId) {
    return null
  }

  if (isColumnDroppable(overId)) {
    const columnId = targetColumnId(overId)

    return {
      taskId: activeId,
      columnId,
      targetPosition: targetPositionFor(columns, columnId),
    }
  }

  const column = columns.find((candidate) => candidate.cards.some((card) => card.id === overId))

  if (column === undefined) {
    return null
  }

  const index = column.cards.findIndex((card) => card.id === overId)

  return {
    taskId: activeId,
    columnId: column.system ? null : column.id,
    targetPosition: index + 1,
  }
}

/** Turns a dnd-kit drop into the move the API takes; an unknown target is a no-op. */
export function cardMoveFromDrop(
  activeId: string,
  overId: string,
  columns: readonly BoardColumn[],
): CardMoveIntent | null {
  return cardIntent(activeId, overId, columns)
}

/** The move menu targets the end of the chosen column. */
export function menuMoveIntent(
  taskId: string,
  columnId: string | null,
  columns: readonly BoardColumn[],
): CardMoveIntent {
  return { taskId, columnId, targetPosition: targetPositionFor(columns, columnId) }
}

/** The names the card chips show, in the order the task stores the tags. */
export function visibleTagNames(
  tagIds: readonly string[],
  names: ReadonlyMap<string, string>,
): { readonly visible: readonly string[]; readonly hidden: number } {
  const resolved = tagIds.map((id) => names.get(id)).filter((name) => name !== undefined)

  return {
    visible: resolved.slice(0, KANBAN_TAG_LIMIT),
    hidden: Math.max(resolved.length - KANBAN_TAG_LIMIT, 0),
  }
}
