import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TaskCountText } from '../rows/TaskCountText'
import { PageHeader } from '../../../shared/ui'

interface UpcomingHeaderProps {
  readonly count: number | null
}

export function UpcomingHeader({ count }: UpcomingHeaderProps): ReactElement {
  const { t } = useTranslation()
  return (
    <PageHeader
      title={t('tasks.upcoming.heading')}
      meta={count === null ? null : <TaskCountText count={count} />}
    />
  )
}
