import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TASK_CREATE_REQUEST_TITLE_MAX_LENGTH } from '../../../shared/api/generated/limits'
import { QuickAddForm } from '../../../shared/ui'
import { useQuickAdd } from '../today/useQuickAdd'
import type { TaskScreenFilter } from './taskScreenModel'

interface TaskQuickAddProps {
  readonly filter: TaskScreenFilter
}

/**
 * The quick add above the card. It sends only the title and the owner, so the
 * new task has no date: a list keeps undated tasks, and the Inbox is the owner
 * of a task without a list (spec 3).
 */
export function TaskQuickAdd({ filter }: TaskQuickAddProps): ReactElement {
  const { t } = useTranslation()
  const add = useQuickAdd('inbox' in filter ? {} : { listId: filter.listId })

  return (
    <QuickAddForm
      add={add}
      maxLength={TASK_CREATE_REQUEST_TITLE_MAX_LENGTH}
      retryLabel={t('tasks.retry')}
      label={t('tasks.list.quickLabel')}
      placeholder={
        'inbox' in filter ? t('tasks.list.inboxQuickPlaceholder') : t('tasks.list.quickPlaceholder')
      }
      errorText={t('tasks.list.addError')}
    />
  )
}
