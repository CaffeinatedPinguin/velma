import { Tooltip, UnstyledButton } from '@mantine/core'
import type { ReactElement } from 'react'
import { TOOLTIP_EVENTS } from '../../../shared/ui'
import styles from './lists.module.css'
import type { NoteListSortableRow } from './useNoteListSortable'

interface NoteListDragHandleProps {
  readonly label: string
  readonly activatorRef: NoteListSortableRow['activatorRef']
  readonly attributes: NoteListSortableRow['activatorAttributes']
  readonly listeners: NoteListSortableRow['activatorListeners']
  readonly disabled: boolean
  readonly dragging?: boolean
}

export function NoteListDragHandle({
  label,
  activatorRef,
  attributes,
  listeners,
  disabled,
  dragging = false,
}: NoteListDragHandleProps): ReactElement {
  return (
    <Tooltip label={label} events={TOOLTIP_EVENTS} withArrow disabled={dragging}>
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
