import { Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '../../../shared/ui'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { TaskListsStatus } from '../model'
import { TaskLoadingRows, TaskLoadError } from '../rows/TaskScreenStates'
import type { TaskRowActions, TaskRowScreen } from './taskRowView'
import { TaskArchivedCard } from './TaskArchivedCard'
import { TaskCompletedCard } from './TaskCompletedCard'
import { TaskOpenCard } from './TaskOpenCard'
import type { TaskScreenFilter, TaskScreenModel } from './taskScreenModel'

interface TaskScreenContentProps {
  readonly model: TaskScreenModel
  readonly filter: TaskScreenFilter
  readonly today: string
  readonly precisePointer: boolean
  readonly actions: TaskRowActions
  readonly onOpen: (task: TaskResponse) => void
}

interface OpenSectionProps {
  readonly model: TaskScreenModel
  readonly screen: TaskRowScreen
  readonly emptyTitle: string
}

/**
 * The open card, or a message. The mockup's empty state belongs only to a list
 * without any task; a list with completed rows gets the short "no open" text.
 */
function OpenSection({ model, screen, emptyTitle }: OpenSectionProps): ReactElement | null {
  const { t } = useTranslation()

  if (model.open.length > 0) {
    return <TaskOpenCard model={model} screen={screen} />
  }

  if (model.completed.total === null) {
    return null
  }

  if (model.completed.total === 0) {
    return <EmptyState title={emptyTitle} message={t('tasks.list.emptyText')} />
  }

  return (
    <Text size="sm" c="dimmed">
      {t('tasks.list.noOpen')}
    </Text>
  )
}

/** The open card, the empty state and the collapsed completed and archived sections. */
export function TaskScreenContent({
  model,
  filter,
  today,
  precisePointer,
  actions,
  onOpen,
}: TaskScreenContentProps): ReactElement {
  const { t } = useTranslation()

  if (model.status === TaskListsStatus.ERROR) {
    return <TaskLoadError message={t('tasks.taskLoadError')} onRetry={model.retryOpen} />
  }

  if (model.status === TaskListsStatus.LOADING) {
    return <TaskLoadingRows />
  }

  const screen: TaskRowScreen = {
    today,
    precisePointer,
    pending: model.toggles.pending,
    movePending: model.order.pending,
    archivePending: model.archive.pending,
    actions,
    onOpen,
  }
  const emptyTitle =
    'inbox' in filter ? t('tasks.list.inboxEmptyTitle') : t('tasks.list.emptyTitle')

  return (
    <>
      <OpenSection model={model} screen={screen} emptyTitle={emptyTitle} />
      <TaskCompletedCard model={model} screen={screen} />
      <TaskArchivedCard model={model} screen={screen} />
    </>
  )
}
