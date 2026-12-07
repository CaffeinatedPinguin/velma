import { Stack, Text, Title } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDayHeading } from '../due/dueFormat'
import { TaskCountText } from '../rows/TaskCountText'
import styles from '../screens.module.css'

interface TodayHeaderProps {
  readonly today: string
  readonly count: number
}

export function TodayHeader({ today, count }: TodayHeaderProps): ReactElement {
  const { t, i18n } = useTranslation()
  return (
    <Stack gap={0} className={styles.screenHeader}>
      <Title order={1}>{t('tasks.today.heading')}</Title>
      <Text size="sm" c="dimmed">
        {formatDayHeading(today, i18n.language)} · <TaskCountText count={count} />
      </Text>
    </Stack>
  )
}
