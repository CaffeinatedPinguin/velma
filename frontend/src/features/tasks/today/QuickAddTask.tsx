import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TASK_CREATE_REQUEST_TITLE_MAX_LENGTH } from '../../../shared/api/generated/limits'
import { QuickAddForm } from '../../../shared/ui'
import { useQuickAdd } from './useQuickAdd'

interface QuickAddTaskProps {
  readonly today: string
}

/**
 * The new task is a whole day in the effective zone (the server stores the
 * person's zone) and goes to the Inbox because the request carries no list.
 */
export function QuickAddTask({ today }: QuickAddTaskProps): ReactElement {
  const { t } = useTranslation()
  const add = useQuickAdd({ startDate: today })

  return (
    <QuickAddForm
      add={add}
      maxLength={TASK_CREATE_REQUEST_TITLE_MAX_LENGTH}
      retryLabel={t('tasks.retry')}
      label={t('tasks.today.quickLabel')}
      placeholder={t('tasks.today.quickPlaceholder')}
      errorText={t('tasks.today.addError')}
    />
  )
}
