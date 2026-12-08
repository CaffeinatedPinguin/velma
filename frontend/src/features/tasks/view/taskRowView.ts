import type { TaskResponse } from '../../../shared/api/generated/types'

export const TaskRowVariant = {
  OPEN: 'open',
  COMPLETED: 'completed',
  ARCHIVED: 'archived',
} as const

export type TaskRowVariant = (typeof TaskRowVariant)[keyof typeof TaskRowVariant]

/** The handlers the row menu of a list task needs. */
export interface TaskRowActions {
  readonly onMoveUp: (task: TaskResponse) => void
  readonly onMoveDown: (task: TaskResponse) => void
  readonly onArchive: (task: TaskResponse) => void
  readonly onRestore: (task: TaskResponse) => void
  readonly onDelete: (task: TaskResponse) => void
}

/** The display state of one row, shared by the open, completed and archived cards. */
export interface TaskRowView {
  readonly today: string
  readonly variant: TaskRowVariant
  readonly pending: boolean
  readonly movePending: boolean
  readonly archivePending: boolean
  readonly precisePointer: boolean
  readonly isFirst: boolean
  readonly isLast: boolean
}

/** What every row of one screen shares; the card adds the variant and its place. */
export interface TaskRowScreen {
  readonly today: string
  readonly precisePointer: boolean
  readonly pending: boolean
  readonly movePending: boolean
  readonly archivePending: boolean
  readonly actions: TaskRowActions
  readonly onOpen: (task: TaskResponse) => void
}

/** The view of row `index` of `total` rows in one card. */
export function taskRowView(
  screen: TaskRowScreen,
  variant: TaskRowVariant,
  index: number,
  total: number,
): TaskRowView {
  return {
    today: screen.today,
    variant,
    pending: screen.pending,
    movePending: screen.movePending,
    archivePending: screen.archivePending,
    precisePointer: screen.precisePointer,
    isFirst: index === 0,
    isLast: index === total - 1,
  }
}
