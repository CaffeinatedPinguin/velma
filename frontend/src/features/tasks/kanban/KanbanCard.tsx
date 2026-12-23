import { Checkbox } from '@mantine/core'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { KanbanCardContent } from './KanbanCardContent'
import { KanbanCardMenu } from './KanbanCardMenu'
import type { BoardColumn } from './model'
import styles from './kanban.module.css'

export interface KanbanCardActions {
  readonly onToggle: (task: TaskResponse, completed: boolean) => void
  readonly onMove: (taskId: string, columnId: string | null) => void
  readonly onDelete: (task: TaskResponse) => void
}

interface KanbanCardProps {
  readonly task: TaskResponse
  readonly columns: readonly BoardColumn[]
  readonly tagNames: ReadonlyMap<string, string>
  readonly today: string
  readonly precisePointer: boolean
  readonly pending: boolean
  readonly actions: KanbanCardActions
}

type SortableCard = ReturnType<typeof useSortable>

const DropSide = { BEFORE: 'before', AFTER: 'after' } as const

type DropSide = (typeof DropSide)[keyof typeof DropSide]

/** A card from above lands after the hovered one, any other card before it. */
function dropSide({ isOver, isDragging, index, activeIndex }: SortableCard): DropSide | undefined {
  if (!isOver || isDragging) {
    return undefined
  }

  return activeIndex !== -1 && activeIndex < index ? DropSide.AFTER : DropSide.BEFORE
}

interface CardTopProps {
  readonly task: TaskResponse
  readonly columns: readonly BoardColumn[]
  readonly tagNames: ReadonlyMap<string, string>
  readonly today: string
  readonly pending: boolean
  readonly actions: KanbanCardActions
  readonly setActivator: SortableCard['setActivatorNodeRef']
  readonly attributes: SortableCard['attributes']
}

interface CardCompleteProps {
  readonly task: TaskResponse
  readonly pending: boolean
  readonly actions: KanbanCardActions
}

/** The completion box of a row; a repeating series has no box. */
function CardComplete({ task, pending, actions }: CardCompleteProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Checkbox
      className={styles.cardCheck}
      size="1rem"
      checked={task.completedAt !== null && task.completedAt !== undefined}
      disabled={pending}
      aria-label={t('tasks.row.complete', { title: task.title })}
      onChange={() => {
        actions.onToggle(task, true)
      }}
    />
  )
}

/** One row: the completion box, the drag surface and the card menu. */
function CardTop({
  task,
  columns,
  tagNames,
  today,
  pending,
  actions,
  setActivator,
  attributes,
}: CardTopProps): ReactElement {
  const series = task.recurrence !== undefined && task.recurrence !== null

  return (
    <div className={styles.cardTop}>
      {series ? null : <CardComplete task={task} pending={pending} actions={actions} />}
      <div ref={setActivator} className={styles.cardBody} {...attributes}>
        <KanbanCardContent task={task} tagNames={tagNames} today={today} />
      </div>
      <KanbanCardMenu
        task={task}
        columns={columns}
        pending={pending}
        onMove={actions.onMove}
        onDelete={actions.onDelete}
      />
    </div>
  )
}

/**
 * One draggable card. A pointer drag starts anywhere on the card; the keyboard
 * drag starts on the focused body, so the checkbox and the menu keep their own
 * keys. The menu stays the touch-friendly alternative.
 */
export function KanbanCard({
  task,
  columns,
  tagNames,
  today,
  precisePointer,
  pending,
  actions,
}: KanbanCardProps): ReactElement {
  const sortable = useSortable({ id: task.id, disabled: !precisePointer || pending })
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, ...move } = sortable

  return (
    <li
      ref={setNodeRef}
      className={styles.card}
      style={{ transform: CSS.Transform.toString(move.transform), transition: move.transition }}
      data-dragging={move.isDragging || undefined}
      data-drop={dropSide(sortable)}
      {...listeners}
    >
      <CardTop
        task={task}
        columns={columns}
        tagNames={tagNames}
        today={today}
        pending={pending}
        actions={actions}
        setActivator={setActivatorNodeRef}
        attributes={attributes}
      />
    </li>
  )
}
