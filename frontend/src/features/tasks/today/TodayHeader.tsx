import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDayHeading } from '../due/dueFormat'
import { TaskCountText } from '../rows/TaskCountText'
import { TaskSearchLink } from '../rows/TaskSearchLink'
import { PageHeader } from '../../../shared/ui'

interface TodayHeaderProps {
  readonly today: string
  readonly count: number | null
}

export function TodayHeader({ today, count }: TodayHeaderProps): ReactElement {
  const { t, i18n } = useTranslation()
  const date = formatDayHeading(today, i18n.language)

  return (
    <PageHeader
      title={t('tasks.today.heading')}
      titleAction={<TaskSearchLink />}
      meta={
        count === null ? (
          date
        ) : (
          <>
            {date} · <TaskCountText count={count} />
          </>
        )
      }
    />
  )
}
