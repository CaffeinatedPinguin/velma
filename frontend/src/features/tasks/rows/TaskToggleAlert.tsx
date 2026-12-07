import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TaskListRetryAlert } from '../page/TaskListRetryAlert'
import type { TaskRowToggles } from './useTaskRowToggles'

interface TaskToggleAlertProps {
  readonly toggles: TaskRowToggles
}

/** A failed completion or occurrence toggle with the retry of the same intent. */
export function TaskToggleAlert({ toggles }: TaskToggleAlertProps): ReactElement {
  const { t } = useTranslation()
  if (toggles.failure === null) {
    return <></>
  }
  return (
    <TaskListRetryAlert
      message={t('tasks.row.toggleError')}
      retryLabel={t('tasks.retry')}
      pending={toggles.pending}
      onRetry={toggles.retry}
    />
  )
}
