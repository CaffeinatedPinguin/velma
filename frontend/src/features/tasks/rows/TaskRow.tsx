import { Checkbox, Tooltip, VisuallyHidden } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { IconRepeat } from '@tabler/icons-react'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { Recurrence, TaskPriority, TaskResponse } from '../../../shared/api/generated/types'
import { TOOLTIP_EVENTS } from '../../../shared/ui'
import { MOBILE_QUERY } from '../model'
import styles from '../screens.module.css'
import { TaskPriorityMark } from './TaskPriorityMark'
import { TaskListDragHandle } from './TaskListDragHandle'
import type { TaskListSortableRow } from './useSortableRow'
import { TASK_ROW_LABEL_KEY, TaskRowState } from './taskRowState'

const DESKTOP_CHECKBOX_SIZE = '1rem'
const PHONE_CHECKBOX_SIZE = '1.375rem'

/** The completion box and the change it starts; null hides the box (a series). */
export interface TaskRowToggle {
  readonly pending: boolean
  readonly onToggle: () => void
}

/** The drag controls of an open row; absent when the row cannot be moved. */
export interface TaskRowDrag extends TaskListSortableRow {
  readonly label: string
  readonly disabled: boolean
  /**
   * A precise pointer drags by the handle; a touch holds the row body, the same
   * mechanism as the task list rows (mockup, ADR 0008).
   */
  readonly viaBody: boolean
}

/** What the row draws; a search result has only these fields of a task. */
export type TaskRowTask = Pick<TaskResponse, 'title' | 'priority' | 'recurrence'>

export interface TaskRowProps {
  readonly task: TaskRowTask
  readonly meta: ReactNode
  readonly overdue: boolean
  readonly state: TaskRowState
  readonly toggle: TaskRowToggle | null
  readonly action?: ReactNode
  readonly drag?: TaskRowDrag | undefined
  readonly onOpen: () => void
}

interface TaskRowMetaProps {
  readonly meta: ReactNode
  readonly overdue: boolean
  readonly recurrence: Recurrence | null
  readonly skipped: boolean
  readonly priority: TaskPriority
}

/** The short rule; the tooltip says in full that the task repeats. */
function TaskRowRepeating({ recurrence }: { readonly recurrence: Recurrence }): ReactElement {
  const { t } = useTranslation()
  const rule = t(`tasks.recurrence.${recurrence.toLowerCase()}`)
  const full = t('tasks.row.repeating', { rule })

  return (
    <span className={styles.taskRepeating} title={full}>
      <IconRepeat size="0.75rem" aria-hidden />
      <span aria-hidden>{rule}</span>
      <VisuallyHidden>{full}</VisuallyHidden>
    </span>
  )
}

function TaskRowMeta({
  meta,
  overdue,
  recurrence,
  skipped,
  priority,
}: TaskRowMetaProps): ReactElement | null {
  const { t } = useTranslation()

  if (priority === 'NONE' && !skipped && meta === null && recurrence === null) {
    return null
  }

  return (
    <span className={styles.taskMeta} data-overdue={overdue}>
      <TaskPriorityMark priority={priority} />
      {skipped ? <span className={styles.taskSkipped}>{t('tasks.row.skipped')}</span> : null}
      {meta}
      {recurrence === null ? null : <TaskRowRepeating recurrence={recurrence} />}
    </span>
  )
}

interface TaskRowToggleBoxProps {
  readonly title: string
  readonly state: TaskRowState
  readonly toggle: TaskRowToggle
}

function TaskRowToggleBox({ title, state, toggle }: TaskRowToggleBoxProps): ReactElement {
  const { t } = useTranslation()
  const isPhone = useMediaQuery(MOBILE_QUERY)

  return (
    <label className={styles.taskToggle}>
      <Checkbox
        checked={state === TaskRowState.COMPLETED}
        indeterminate={state === TaskRowState.SKIPPED}
        disabled={toggle.pending}
        aria-label={t(TASK_ROW_LABEL_KEY[state], { title })}
        size={isPhone ? PHONE_CHECKBOX_SIZE : DESKTOP_CHECKBOX_SIZE}
        onChange={toggle.onToggle}
      />
    </label>
  )
}

interface TaskRowBodyProps extends TaskRowMetaProps {
  readonly title: string
  readonly onOpen: () => void
  readonly drag?: TaskRowDrag | undefined
}

const KEYBOARD_LISTENER = 'onKeyDown'

// On the touch path the title button is the drag activator, but Enter and Space
// must keep opening the editor instead of lifting the row: those are the native
// button keys, and dnd-kit's keyboard sensor would take them over. The pointer
// listeners stay, so a hold still drags, and the row menu carries the keyboard
// order.
function pointerListeners(
  listeners: TaskRowDrag['activatorListeners'],
): TaskRowDrag['activatorListeners'] {
  return Object.fromEntries(
    Object.entries(listeners ?? {}).filter(([eventName]) => eventName !== KEYBOARD_LISTENER),
  )
}

function TaskRowBody({
  title,
  meta,
  overdue,
  recurrence,
  skipped,
  priority,
  onOpen,
  drag,
}: TaskRowBodyProps): ReactElement {
  const body = drag?.viaBody === true ? drag : undefined

  return (
    <span className={styles.taskBody} {...pointerListeners(body?.activatorListeners)}>
      <button
        ref={body?.activatorRef}
        type="button"
        className={styles.taskTitle}
        onClick={onOpen}
        {...(body?.activatorAttributes ?? {})}
      >
        {title}
      </button>
      <TaskRowMeta
        meta={meta}
        overdue={overdue}
        recurrence={recurrence}
        skipped={skipped}
        priority={priority}
      />
    </span>
  )
}

/** A series has no box on a list; the mark keeps the titles aligned. */
function TaskRowSeriesMark(): ReactElement {
  const { t } = useTranslation()
  const label = t('tasks.row.series')

  return (
    <Tooltip label={label} events={TOOLTIP_EVENTS} withArrow>
      <span className={styles.taskToggle} title={label}>
        <IconRepeat size="1rem" aria-hidden />
      </span>
    </Tooltip>
  )
}

/**
 * The box of a task, or the series mark where the API completes occurrences.
 * Another row without a box keeps the column empty, so the titles stay aligned.
 */
function TaskRowLead({
  task,
  state,
  toggle,
}: {
  readonly task: TaskRowTask
  readonly state: TaskRowState
  readonly toggle: TaskRowToggle | null
}): ReactElement {
  if (toggle !== null) {
    return <TaskRowToggleBox title={task.title} state={state} toggle={toggle} />
  }

  return (task.recurrence ?? null) !== null ? (
    <TaskRowSeriesMark />
  ) : (
    <span className={styles.taskToggle} />
  )
}

/** Marks a row with a handle, so rows without one can keep their titles in line. */
function handleMark(drag: TaskRowDrag | undefined): true | undefined {
  return drag?.viaBody === false ? true : undefined
}

/** The handle of a precise pointer; a touch holds the row body instead. */
function TaskRowHandle({ drag }: { readonly drag?: TaskRowDrag | undefined }): ReactElement | null {
  if (drag === undefined || drag.viaBody) {
    return null
  }

  return (
    <TaskListDragHandle
      label={drag.label}
      activatorRef={drag.activatorRef}
      attributes={drag.activatorAttributes}
      listeners={drag.activatorListeners}
      disabled={drag.disabled}
      dragging={drag.dragging}
    />
  )
}

/**
 * One compact task row. The completion box and the title column never move:
 * the priority text mark lives in the metadata line, after the title, so a set
 * priority cannot shift the checkbox (desktop and phone). On the desktop the
 * metadata sits at the end of the line and on the phone it is the second line
 * under the title. The title opens the editor. A repeating series has no box,
 * because the API completes its occurrences; the list screen puts the row menu
 * in the action slot. The priority bar and the overdue text carry the state
 * together with the text, never colour alone (ADR 0009).
 */
export function TaskRow({
  task,
  meta,
  overdue,
  state,
  toggle,
  action,
  drag,
  onOpen,
}: TaskRowProps): ReactElement {
  const skipped = state === TaskRowState.SKIPPED

  return (
    <li
      ref={drag?.rowRef}
      className={styles.taskRow}
      data-overdue={overdue}
      data-completed={state === TaskRowState.COMPLETED}
      data-skipped={state === TaskRowState.SKIPPED}
      data-handle={handleMark(drag)}
      data-dragging={drag?.dragging === true ? true : undefined}
      data-over={drag?.over === true ? true : undefined}
      style={drag?.style}
    >
      <TaskRowHandle drag={drag} />
      <span className={styles.taskPriority} data-priority={task.priority} aria-hidden />
      <TaskRowLead task={task} state={state} toggle={toggle} />
      <TaskRowBody
        title={task.title}
        meta={meta}
        overdue={overdue}
        recurrence={task.recurrence ?? null}
        skipped={skipped}
        priority={task.priority}
        drag={drag}
        onOpen={onOpen}
      />
      {action === undefined ? null : <span className={styles.taskAction}>{action}</span>}
    </li>
  )
}
