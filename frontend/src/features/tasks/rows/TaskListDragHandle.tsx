import { Tooltip, UnstyledButton } from '@mantine/core'
import type { ReactElement } from 'react'
import styles from '../tasks.module.css'
import type { TaskListSortableRow } from './useSortableRow'

interface TaskListDragHandleProps {
  readonly label: string
  readonly activatorRef: TaskListSortableRow['activatorRef']
  readonly attributes: TaskListSortableRow['activatorAttributes']
  readonly listeners: TaskListSortableRow['activatorListeners']
  readonly disabled: boolean
}

// The handle is the row's keyboard and precise-pointer activator; its accessible
// name names the list it moves (mockup, ADR 0008).
export function TaskListDragHandle({
  label,
  activatorRef,
  attributes,
  listeners,
  disabled,
}: TaskListDragHandleProps): ReactElement {
  return (
    // The handle shows only the ⋮⋮ symbol, so the tooltip names it too and
    // repeats the accessible name on keyboard focus.
    <Tooltip label={label} events={{ hover: true, focus: true, touch: false }}>
      <UnstyledButton
        ref={activatorRef}
        className={styles.dragHandle}
        aria-label={label}
        disabled={disabled}
        {...attributes}
        {...listeners}
      >
        <span aria-hidden>⋮⋮</span>
      </UnstyledButton>
    </Tooltip>
  )
}
