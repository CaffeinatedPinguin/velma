import { Checkbox, Tooltip } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { IconRepeat } from '@tabler/icons-react'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { Recurrence, TaskPriority } from '../../../shared/api/generated/types'
import { MOBILE_QUERY } from '../model'
import styles from '../screens.module.css'
import { TASK_ROW_LABEL_KEY, TaskRowState } from './taskRowState'

const DESKTOP_CHECKBOX_SIZE = '1rem'
const PHONE_CHECKBOX_SIZE = '1.375rem'

/** A short visible mark per priority; NONE has none (ADR 0009: never colour alone). */
const PRIORITY_MARK: Readonly<Record<TaskPriority, string | null>> = {
  NONE: null,
  LOW: '!',
  MEDIUM: '!!',
  HIGH: '!!!',
}

/** The completion box and the change it starts; null hides the box (a series). */
export interface TaskRowToggle {
  readonly pending: boolean
  readonly onToggle: () => void
}

export interface TaskRowProps {
  readonly title: string
  readonly meta: string | null
  readonly overdue: boolean
  readonly priority: TaskPriority
  readonly recurrence: Recurrence | null
  readonly state: TaskRowState
  readonly toggle: TaskRowToggle | null
  readonly action?: ReactNode
}

interface TaskRowMetaProps {
  readonly meta: string | null
  readonly overdue: boolean
  readonly recurrence: Recurrence | null
  readonly skipped: boolean
  readonly priority: TaskPriority
}

function TaskRowMeta({
  meta,
  overdue,
  recurrence,
  skipped,
  priority,
}: TaskRowMetaProps): ReactElement | null {
  const { t } = useTranslation()
  if (PRIORITY_MARK[priority] === null && !skipped && meta === null && recurrence === null) {
    return null
  }
  const repeating =
    recurrence === null
      ? null
      : t('tasks.row.repeating', { rule: t(`tasks.recurrence.${recurrence.toLowerCase()}`) })
  return (
    <span className={styles.taskMeta} data-overdue={overdue}>
      <TaskPriorityMark priority={priority} />
      {skipped ? <span className={styles.taskSkipped}>{t('tasks.row.skipped')}</span> : null}
      {meta === null ? null : <span>{meta}</span>}
      {repeating === null ? null : (
        <span className={styles.taskRepeating}>
          <IconRepeat size="0.75rem" aria-hidden />
          {repeating}
        </span>
      )}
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
}

function TaskRowBody({
  title,
  meta,
  overdue,
  recurrence,
  skipped,
  priority,
}: TaskRowBodyProps): ReactElement {
  return (
    <span className={styles.taskBody}>
      <span className={styles.taskTitle}>{title}</span>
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

function TaskPriorityMark({ priority }: { readonly priority: TaskPriority }): ReactElement | null {
  const { t } = useTranslation()
  const mark = PRIORITY_MARK[priority]
  if (mark === null) {
    return null
  }
  const label = t(`common.priority.${priority.toLowerCase()}`)
  return (
    // The mark is a symbol, so it also carries the same name as a tooltip; it
    // is focusable to show the tooltip on keyboard focus (the owner's rule for
    // every icon and symbol). The accessible name stays on the mark itself.
    <Tooltip label={label} events={{ hover: true, focus: true, touch: false }}>
      <span
        className={styles.taskPriorityMark}
        data-priority={priority}
        role="img"
        aria-label={label}
        tabIndex={0}
      >
        <span aria-hidden>{mark}</span>
      </span>
    </Tooltip>
  )
}

/**
 * One compact task row. The completion box and the title column never move:
 * the priority text mark lives in the metadata line, after the title, so a set
 * priority cannot shift the checkbox (desktop and phone). On the desktop the
 * metadata sits at the end of the line; on the phone it is the second line
 * under the title. A repeating series has no box, because the API completes
 * its occurrences; the list screen puts the row menu in the action slot. The
 * priority bar and the overdue text carry the state together with the text,
 * never colour alone (ADR 0009).
 */
export function TaskRow({
  title,
  meta,
  overdue,
  priority,
  recurrence,
  state,
  toggle,
  action,
}: TaskRowProps): ReactElement {
  const skipped = state === TaskRowState.SKIPPED
  return (
    <li
      className={styles.taskRow}
      data-overdue={overdue}
      data-completed={state === TaskRowState.COMPLETED}
      data-skipped={state === TaskRowState.SKIPPED}
    >
      <span className={styles.taskPriority} data-priority={priority} aria-hidden />
      {toggle === null ? null : <TaskRowToggleBox title={title} state={state} toggle={toggle} />}
      <TaskRowBody
        title={title}
        meta={meta}
        overdue={overdue}
        recurrence={recurrence}
        skipped={skipped}
        priority={priority}
      />
      {action === undefined ? null : <span className={styles.taskAction}>{action}</span>}
    </li>
  )
}
