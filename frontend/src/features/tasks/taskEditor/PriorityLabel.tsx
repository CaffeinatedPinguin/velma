import { Group } from '@mantine/core'
import type { ReactElement } from 'react'
import type { TaskPriority } from '../../../shared/api/generated/types'
import { PRIORITY_ICON } from '../rows/priorityIcons'
import styles from '../screens.module.css'

/** The coloured icon of one priority; the name stands next to it. */
export function PriorityIcon({ priority }: { readonly priority: TaskPriority }): ReactElement {
  const Shape = PRIORITY_ICON[priority]

  return (
    <span className={styles.taskPriorityMark} data-priority={priority} aria-hidden>
      <Shape size="1rem" stroke={2.5} />
    </span>
  )
}

export function PriorityLabel({
  priority,
  name,
}: {
  readonly priority: TaskPriority
  readonly name: string
}): ReactElement {
  return (
    <Group component="span" gap="xs" wrap="nowrap" title={name}>
      <PriorityIcon priority={priority} />
      {name}
    </Group>
  )
}
