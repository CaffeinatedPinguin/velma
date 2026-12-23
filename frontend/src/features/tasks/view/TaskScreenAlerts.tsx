import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TaskListRetryAlert } from '../page/TaskListRetryAlert'
import type { TaskScreenModel } from './taskScreenModel'

interface TaskScreenAlertsProps {
  readonly model: TaskScreenModel
}

// The order and the archive failures share the alert shape of the lists page.
export function TaskScreenAlerts({ model }: TaskScreenAlertsProps): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      {model.order.failedMove === null ? null : (
        <TaskListRetryAlert
          message={t('tasks.list.taskOrderError')}
          retryLabel={t('tasks.list.retryTaskOrder')}
          pending={model.order.pending}
          onRetry={model.order.retry}
        />
      )}
      {model.archive.failed === null ? null : (
        <TaskListRetryAlert
          message={t('tasks.list.taskArchiveError')}
          retryLabel={t('tasks.retry')}
          pending={model.archive.pending}
          onRetry={model.archive.retry}
        />
      )}
    </>
  )
}
