import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TaskCountText } from '../rows/TaskCountText'
import { TaskPageHeader } from '../view/TaskPageHeader'

interface UpcomingHeaderProps {
  readonly count: number | null
}

export function UpcomingHeader({ count }: UpcomingHeaderProps): ReactElement {
  const { t } = useTranslation()
  return (
    <TaskPageHeader
      title={t('tasks.upcoming.heading')}
      meta={count === null ? null : <TaskCountText count={count} />}
    />
  )
}
