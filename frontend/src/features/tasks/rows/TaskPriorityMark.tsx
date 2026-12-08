import { Tooltip } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskPriority } from '../../../shared/api/generated/types'
import styles from '../screens.module.css'

/** A short visible mark per priority; NONE has none (ADR 0009: never colour alone). */
const PRIORITY_MARK: Readonly<Record<TaskPriority, string | null>> = {
  NONE: null,
  LOW: '!',
  MEDIUM: '!!',
  HIGH: '!!!',
}

interface TaskPriorityMarkProps {
  readonly priority: TaskPriority
  /** A kanban card shows a dot; its name stays in the tooltip. */
  readonly dot?: boolean
}

/** The priority mark with the same name in a tooltip and the accessible tree. */
export function TaskPriorityMark({
  priority,
  dot = false,
}: TaskPriorityMarkProps): ReactElement | null {
  const { t } = useTranslation()
  const mark = PRIORITY_MARK[priority]
  if (mark === null) {
    return null
  }
  const label = t(`common.priority.${priority.toLowerCase()}`)
  return (
    <Tooltip label={label} events={{ hover: true, focus: true, touch: false }}>
      <span
        className={dot ? styles.taskPriorityDot : styles.taskPriorityMark}
        data-priority={priority}
        role="img"
        aria-label={label}
        tabIndex={0}
      >
        {dot ? null : <span aria-hidden>{mark}</span>}
      </span>
    </Tooltip>
  )
}
