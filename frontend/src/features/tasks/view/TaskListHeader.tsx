import { Stack, Text, Title } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'
import { TaskCountText } from '../rows/TaskCountText'
import styles from '../screens.module.css'

interface TaskListHeaderProps {
  readonly title: string
  readonly count: number
  readonly action?: ReactNode
}

/**
 * The list name with the number of its open tasks and an optional control on
 * the right (the List/Kanban switch, mockup variant B). On the phone the
 * control gets its own row, so a long name never pushes it out of view.
 */
export function TaskListHeader({ title, count, action }: TaskListHeaderProps): ReactElement {
  return (
    <div className={styles.screenHeader}>
      <Stack gap={0} className={styles.screenHeaderTitle}>
        <Title order={1} lineClamp={2}>
          {title}
        </Title>
        <Text size="sm" c="dimmed">
          <TaskCountText count={count} />
        </Text>
      </Stack>
      {action === undefined ? null : <div className={styles.screenHeaderAction}>{action}</div>}
    </div>
  )
}
