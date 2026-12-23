import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskListResponse } from '../../../shared/api/generated/types'
import type { TaskListRowActions } from '../model'
import { TaskListDesktopMenu } from './TaskListDesktopMenu'
import { TaskListPhoneSheet } from './TaskListPhoneSheet'
import { useTaskListMenuItems } from './useTaskListMenuItems'

interface TaskListMenuProps {
  readonly list: TaskListResponse
  readonly isFirst: boolean
  readonly isLast: boolean
  readonly isPhone: boolean
  readonly movePending: boolean
  readonly archivePending: boolean
  readonly actions: TaskListRowActions
}

// Desktop uses the Mantine menu; the phone opens the bottom sheet from the
// mockup. Both share one item list, so the actions cannot drift apart.
export function TaskListMenu({
  list,
  isFirst,
  isLast,
  isPhone,
  movePending,
  archivePending,
  actions,
}: TaskListMenuProps): ReactElement {
  const { t } = useTranslation()
  const items = useTaskListMenuItems({
    list,
    isFirst,
    isLast,
    movePending,
    archivePending,
    actions,
  })
  const label = t('tasks.menuLabel', { name: list.name })

  if (isPhone) {
    return <TaskListPhoneSheet list={list} label={label} items={items} />
  }

  return <TaskListDesktopMenu label={label} items={items} />
}
