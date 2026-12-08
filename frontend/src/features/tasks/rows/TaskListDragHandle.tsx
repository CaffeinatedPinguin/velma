import { Tooltip, UnstyledButton } from '@mantine/core'
import type { ReactElement } from 'react'
import { TOOLTIP_EVENTS } from '../../../shared/ui'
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
// name names the list it moves (mockup, ADR 0008). It shows only the ⋮⋮ symbol,
// so the tooltip repeats the name on hover and keyboard focus.
export function TaskListDragHandle({
  label,
  activatorRef,
  attributes,
  listeners,
  disabled,
}: TaskListDragHandleProps): ReactElement {
  return (
    <Tooltip label={label} events={TOOLTIP_EVENTS} withArrow>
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
