import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TaskListRetryAlert } from './TaskListRetryAlert'
import type { TaskListsScreenModel } from './useTaskListsScreen'

interface TaskListsAlertsProps {
  readonly model: TaskListsScreenModel
}

// The order and the archive failures share one alert shape above the card
// (spec 5, round 4).
export function TaskListsAlerts({ model }: TaskListsAlertsProps): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      {model.failedMove === null ? null : (
        <TaskListRetryAlert
          message={t('tasks.list.orderError')}
          retryLabel={t('tasks.list.retryOrder')}
          pending={model.movePending}
          onRetry={model.retryMove}
        />
      )}
      {model.failedArchive === null ? null : (
        <TaskListRetryAlert
          message={t('tasks.list.archiveError')}
          retryLabel={t('tasks.retry')}
          pending={model.archivePending}
          onRetry={model.retryArchive}
        />
      )}
    </>
  )
}
