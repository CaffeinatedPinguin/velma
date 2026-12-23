import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import type { TaskListMenuItem } from '../model'
import type { TaskRowActions, TaskRowView } from './taskRowView'
import { TaskRowVariant } from './taskRowView'

interface TaskRowMenuItemsOptions {
  readonly task: TaskResponse
  readonly view: TaskRowView
  readonly actions: TaskRowActions
}

type MenuEntry = readonly [
  key: string,
  label: string,
  disabled: boolean,
  danger: boolean,
  run: (task: TaskResponse) => void,
]

function toMenuItems(entries: readonly MenuEntry[], task: TaskResponse): TaskListMenuItem[] {
  return entries.map(([key, label, disabled, danger, run]) => ({
    key,
    label,
    disabled,
    danger,
    onSelect: () => {
      run(task)
    },
  }))
}

// The menu is an order control next to dragging: the edge rows disable the move
// instead of hiding it, and so does a request in flight.
export function useTaskRowMenuItems({
  task,
  view,
  actions,
}: TaskRowMenuItemsOptions): TaskListMenuItem[] {
  const { t } = useTranslation()
  const { movePending, archivePending, isFirst, isLast, variant } = view
  const up: MenuEntry = ['up', t('tasks.moveUp'), movePending || isFirst, false, actions.onMoveUp]
  const down: MenuEntry = [
    'down',
    t('tasks.moveDown'),
    movePending || isLast,
    false,
    actions.onMoveDown,
  ]
  const archive: MenuEntry = [
    'archive',
    t('tasks.archive'),
    archivePending,
    false,
    actions.onArchive,
  ]
  const restore: MenuEntry = [
    'restore',
    t('tasks.restore'),
    archivePending,
    false,
    actions.onRestore,
  ]
  const remove: MenuEntry = ['delete', t('tasks.row.delete'), false, true, actions.onDelete]
  let entries: readonly MenuEntry[]

  if (variant === TaskRowVariant.ARCHIVED) {
    entries = [restore, remove]
  } else if (variant === TaskRowVariant.OPEN) {
    entries = [up, down, archive, remove]
  } else {
    entries = [archive, remove]
  }

  return toMenuItems(entries, task)
}
