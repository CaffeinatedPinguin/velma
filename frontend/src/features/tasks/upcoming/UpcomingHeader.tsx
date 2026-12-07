import { Stack, Text, Title } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TaskCountText } from '../rows/TaskCountText'
import styles from '../screens.module.css'

interface UpcomingHeaderProps {
  readonly count: number
}

export function UpcomingHeader({ count }: UpcomingHeaderProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Stack gap={0} className={styles.screenHeader}>
      <Title order={1}>{t('tasks.upcoming.heading')}</Title>
      <Text size="sm" c="dimmed">
        <TaskCountText count={count} />
      </Text>
    </Stack>
  )
}
