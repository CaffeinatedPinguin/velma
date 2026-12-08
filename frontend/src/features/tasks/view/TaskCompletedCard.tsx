import { Button, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { TaskListsStatus } from '../model'
import { TaskListItemRow } from './TaskListItemRow'
import { TaskCountText } from '../rows/TaskCountText'
import { TaskLoadingRows, TaskLoadError } from '../rows/TaskScreenStates'
import styles from '../screens.module.css'
import type { TaskScreenModel } from './taskScreenModel'

interface TaskCompletedCardProps {
  readonly model: TaskScreenModel
  readonly today: string
  readonly onOpen: (task: TaskResponse) => void
  readonly onDelete: (task: TaskResponse) => void
}

function CompletedBody({ model, today, onOpen, onDelete }: TaskCompletedCardProps): ReactElement {
  const { t } = useTranslation()
  if (model.completedStatus === TaskListsStatus.ERROR) {
    return <TaskLoadError message={t('tasks.taskLoadError')} onRetry={model.retryCompleted} />
  }
  if (model.completedStatus === TaskListsStatus.LOADING) {
    return <TaskLoadingRows />
  }
  if (model.completed.length === 0) {
    return (
      <Text size="sm" c="dimmed" p="md">
        {t('tasks.list.noCompleted')}
      </Text>
    )
  }
  return (
    <ul className={styles.groupRows}>
      {model.completed.map((task) => (
        <TaskListItemRow
          key={task.id}
          task={task}
          today={today}
          pending={model.toggles.pending}
          onToggle={model.toggles.toggleTask}
          onOpen={onOpen}
          onDelete={onDelete}
        />
      ))}
    </ul>
  )
}

/**
 * "Ukończone" starts collapsed and asks the server only after the first
 * expansion, because the completed rows are not part of the initial screen.
 */
export function TaskCompletedCard({
  model,
  today,
  onOpen,
  onDelete,
}: TaskCompletedCardProps): ReactElement {
  const { t } = useTranslation()
  return (
    <section className={styles.group} aria-label={t('tasks.list.completed')}>
      <header className={styles.completedHeader}>
        <h2 className={styles.groupTitle}>{t('tasks.list.completed')}</h2>
        {model.completedTotal === null ? null : (
          <span className={styles.completedCount}>
            <TaskCountText count={model.completedTotal} />
          </span>
        )}
        <span className={styles.completedAction}>
          <Button
            variant="subtle"
            size="compact-sm"
            onClick={model.completedShown ? model.hideCompleted : model.showCompleted}
          >
            {model.completedShown ? t('tasks.list.hideCompleted') : t('tasks.list.showCompleted')}
          </Button>
        </span>
      </header>
      {model.completedShown ? (
        <CompletedBody model={model} today={today} onOpen={onOpen} onDelete={onDelete} />
      ) : null}
    </section>
  )
}
