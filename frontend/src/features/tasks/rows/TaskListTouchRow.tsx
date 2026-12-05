import type { ReactElement } from 'react'
import type { TaskListRowProps } from '../model'
import styles from '../tasks.module.css'
import { TaskListMenu } from '../menu/TaskListMenu'
import { useSortableRow } from './useSortableRow'

// On touch the row body is the activator, so the menu button never starts a
// drag and a hold on the body still does (round 4).
export function TaskListTouchRow({
  list,
  isFirst,
  isLast,
  isPhone,
  movePending,
  archivePending,
  actions,
}: TaskListRowProps): ReactElement {
  const { rowRef, activatorRef, activatorAttributes, activatorListeners, style, dragging } =
    useSortableRow(list, movePending)

  return (
    <li
      ref={rowRef}
      className={styles.row}
      data-phone={isPhone || undefined}
      data-dragging={dragging || undefined}
      style={style}
    >
      <div
        ref={activatorRef}
        className={styles.rowBody}
        {...activatorAttributes}
        {...activatorListeners}
      >
        <span className={styles.name}>{list.name}</span>
      </div>
      <TaskListMenu
        list={list}
        isFirst={isFirst}
        isLast={isLast}
        isPhone={isPhone}
        movePending={movePending}
        archivePending={archivePending}
        actions={actions}
      />
    </li>
  )
}
