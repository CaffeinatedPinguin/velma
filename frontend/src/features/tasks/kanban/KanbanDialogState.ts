import type { KanbanColumnResponse, TaskResponse } from '../../../shared/api/generated/types'

export const KanbanDialogKind = {
  ADD_COLUMN: 'addColumn',
  RENAME_COLUMN: 'renameColumn',
  DELETE_COLUMN: 'deleteColumn',
  DELETE_TASK: 'deleteTask',
} as const

export type KanbanDialogState =
  | { readonly kind: typeof KanbanDialogKind.ADD_COLUMN }
  | { readonly kind: typeof KanbanDialogKind.RENAME_COLUMN; readonly column: KanbanColumnResponse }
  | { readonly kind: typeof KanbanDialogKind.DELETE_COLUMN; readonly column: KanbanColumnResponse }
  | { readonly kind: typeof KanbanDialogKind.DELETE_TASK; readonly task: TaskResponse }
