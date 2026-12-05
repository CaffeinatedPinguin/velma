import type { ReactElement } from 'react'
import type { TaskListResponse } from '../../../shared/api/generated/types'
import type { TaskListRowActions } from '../model'
import { TaskListEmptyState } from './TaskListEmptyState'
import { TaskListRow } from './TaskListRow'

interface TaskListActiveRowsProps {
  readonly lists: readonly TaskListResponse[]
  readonly isPhone: boolean
  readonly precisePointer: boolean
  readonly movePending: boolean
  readonly archivePending: boolean
  readonly onCreate: () => void
  readonly actions: TaskListRowActions
}

// The active rows inside the sortable context; the inbox stays outside it.
export function TaskListActiveRows({
  lists,
  isPhone,
  precisePointer,
  movePending,
  archivePending,
  onCreate,
  actions,
}: TaskListActiveRowsProps): ReactElement {
  if (lists.length === 0) {
    return (
      <li>
        <TaskListEmptyState onCreate={onCreate} />
      </li>
    )
  }
  return (
    <>
      {lists.map((list, index) => (
        <TaskListRow
          key={list.id}
          list={list}
          isFirst={index === 0}
          isLast={index === lists.length - 1}
          isPhone={isPhone}
          precisePointer={precisePointer}
          movePending={movePending}
          archivePending={archivePending}
          actions={actions}
        />
      ))}
    </>
  )
}
