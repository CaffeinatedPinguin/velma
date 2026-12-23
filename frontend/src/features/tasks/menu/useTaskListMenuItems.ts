import { useTranslation } from 'react-i18next'
import type { TaskListResponse } from '../../../shared/api/generated/types'
import type { TaskListMenuItem, TaskListRowActions } from '../model'

type MenuEntry = readonly [
  key: string,
  label: string,
  disabled: boolean,
  danger: boolean,
  run: (list: TaskListResponse) => void,
]

export interface TaskListMenuItemsOptions {
  readonly list: TaskListResponse
  readonly isFirst: boolean
  readonly isLast: boolean
  /** A move in flight keeps both order items disabled until it settles. */
  readonly movePending: boolean
  /** An archive or restore in flight disables the next one instead of dropping it. */
  readonly archivePending: boolean
  readonly actions: TaskListRowActions
}

// The menu is an order control next to dragging, so the edge rows disable the
// move instead of hiding it (mockup), and so does a pending move (round 4). A
// pending archive disables the archive item the same way (round 5).
export function useTaskListMenuItems({
  list,
  isFirst,
  isLast,
  movePending,
  archivePending,
  actions,
}: TaskListMenuItemsOptions): TaskListMenuItem[] {
  const { t } = useTranslation()
  const entries: readonly MenuEntry[] = [
    ['rename', t('tasks.rename'), false, false, actions.onRename],
    ['up', t('tasks.moveUp'), movePending || isFirst, false, actions.onMoveUp],
    ['down', t('tasks.moveDown'), movePending || isLast, false, actions.onMoveDown],
    ['archive', t('tasks.archive'), archivePending, false, actions.onArchive],
    ['delete', t('tasks.deleteList'), false, true, actions.onDelete],
  ]

  return entries.map(([key, label, disabled, danger, run]) => ({
    key,
    label,
    disabled,
    danger,
    onSelect: () => {
      run(list)
    },
  }))
}
