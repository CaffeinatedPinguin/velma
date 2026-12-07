import { Stack, Text, Title } from '@mantine/core'
import type { ReactElement } from 'react'
import { TaskCountText } from '../rows/TaskCountText'
import styles from '../screens.module.css'

interface TaskListHeaderProps {
  readonly title: string
  readonly count: number
}

/** The list name with the number of its open tasks (mockup, variant B). */
export function TaskListHeader({ title, count }: TaskListHeaderProps): ReactElement {
  return (
    <Stack gap={0} className={styles.screenHeader}>
      <Title order={1}>{title}</Title>
      <Text size="sm" c="dimmed">
        <TaskCountText count={count} />
      </Text>
    </Stack>
  )
}
