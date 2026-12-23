import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TaskListRetryAlert } from '../page/TaskListRetryAlert'
import { TaskToggleAlert } from '../rows/TaskToggleAlert'
import type { TodayScreenModel } from './useTodayScreen'

interface TodayAlertsProps {
  readonly model: TodayScreenModel
}

/** The row and the "Przełóż na dziś" failures offer the same intent again. */
export function TodayAlerts({ model }: TodayAlertsProps): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      <TaskToggleAlert toggles={model.toggles} />
      {model.move.failed.length > 0 ? (
        <TaskListRetryAlert
          message={t('tasks.today.moveError')}
          retryLabel={t('tasks.retry')}
          pending={model.move.pending}
          onRetry={model.move.retry}
        />
      ) : null}
    </>
  )
}
