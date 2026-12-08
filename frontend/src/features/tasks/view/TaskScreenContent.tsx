import { Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { TaskListsStatus } from '../model'
import { TaskEmptyState, TaskLoadingRows, TaskLoadError } from '../rows/TaskScreenStates'
import { TaskCompletedCard } from './TaskCompletedCard'
import { TaskOpenCard } from './TaskOpenCard'
import type { TaskScreenFilter, TaskScreenModel } from './taskScreenModel'

interface TaskScreenContentProps {
  readonly model: TaskScreenModel
  readonly filter: TaskScreenFilter
  readonly today: string
  readonly onOpen: (task: TaskResponse) => void
  readonly onDelete: (task: TaskResponse) => void
}

interface OpenSectionProps {
  readonly model: TaskScreenModel
  readonly today: string
  readonly onOpen: (task: TaskResponse) => void
  readonly onDelete: (task: TaskResponse) => void
  readonly emptyTitle: string
}

/**
 * The open card, or a message. The mockup's empty state belongs only to a list
 * without any task; a list with completed rows gets the short "no open" text.
 */
function OpenSection({
  model,
  today,
  onOpen,
  onDelete,
  emptyTitle,
}: OpenSectionProps): ReactElement | null {
  const { t } = useTranslation()
  if (model.open.length > 0) {
    return <TaskOpenCard model={model} today={today} onOpen={onOpen} onDelete={onDelete} />
  }
  if (model.completedTotal === null) {
    return null
  }
  if (model.completedTotal === 0) {
    return <TaskEmptyState title={emptyTitle} message={t('tasks.list.emptyText')} />
  }
  return (
    <Text size="sm" c="dimmed">
      {t('tasks.list.noOpen')}
    </Text>
  )
}

/** The open card, the empty state and the collapsed completed section. */
export function TaskScreenContent({
  model,
  filter,
  today,
  onOpen,
  onDelete,
}: TaskScreenContentProps): ReactElement {
  const { t } = useTranslation()
  if (model.status === TaskListsStatus.ERROR) {
    return <TaskLoadError message={t('tasks.taskLoadError')} onRetry={model.retryOpen} />
  }
  if (model.status === TaskListsStatus.LOADING) {
    return <TaskLoadingRows />
  }
  const emptyTitle =
    'inbox' in filter ? t('tasks.list.inboxEmptyTitle') : t('tasks.list.emptyTitle')
  return (
    <>
      <OpenSection
        model={model}
        today={today}
        onOpen={onOpen}
        onDelete={onDelete}
        emptyTitle={emptyTitle}
      />
      <TaskCompletedCard model={model} today={today} onOpen={onOpen} onDelete={onDelete} />
    </>
  )
}
