import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskListRowProps } from '../model'
import styles from '../tasks.module.css'
import { TaskListMenu } from '../menu/TaskListMenu'
import { TaskListDragHandle } from './TaskListDragHandle'
import { useSortableRow } from './useSortableRow'

// A precise pointer drags by the handle, so the row keeps its menu clickable.
export function TaskListDesktopRow(props: TaskListRowProps): ReactElement {
  const { list, isFirst, isLast, isPhone, movePending, archivePending, actions } = props
  const { t } = useTranslation()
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
      <TaskListDragHandle
        label={t('tasks.dragHandle', { name: list.name })}
        activatorRef={activatorRef}
        attributes={activatorAttributes}
        listeners={activatorListeners}
        disabled={movePending}
        dragging={dragging}
      />
      <span className={styles.name}>{list.name}</span>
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
