import { Tooltip } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskPriority } from '../../../shared/api/generated/types'
import styles from '../screens.module.css'
import { PRIORITY_ICON } from './priorityIcons'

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

  if (priority === 'NONE') {
    return null
  }

  const label = t(`common.priority.${priority.toLowerCase()}`)
  const PriorityIcon = PRIORITY_ICON[priority]

  return (
    <Tooltip label={label} events={{ hover: true, focus: true, touch: false }}>
      <span
        className={dot ? styles.taskPriorityDot : styles.taskPriorityMark}
        data-priority={priority}
        role="img"
        aria-label={label}
        tabIndex={0}
      >
        {dot ? null : <PriorityIcon size="0.875rem" stroke={2.5} aria-hidden />}
      </span>
    </Tooltip>
  )
}
