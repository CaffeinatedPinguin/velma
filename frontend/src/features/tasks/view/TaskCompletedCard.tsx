import { Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TaskListsStatus } from '../model'
import { CollapsibleHeader } from '../rows/CollapsibleHeader'
import { TaskLoadingRows, TaskLoadError } from '../rows/TaskScreenStates'
import styles from '../screens.module.css'
import { TaskListItemRow } from './TaskListItemRow'
import type { TaskScreenModel } from './taskScreenModel'
import type { TaskRowScreen } from './taskRowView'
import { TaskRowVariant, taskRowView } from './taskRowView'

interface TaskCompletedCardProps {
  readonly model: TaskScreenModel
  readonly screen: TaskRowScreen
}

function CompletedBody({ model, screen }: TaskCompletedCardProps): ReactElement {
  const { t } = useTranslation()

  if (model.completed.status === TaskListsStatus.ERROR) {
    return <TaskLoadError message={t('tasks.taskLoadError')} onRetry={model.completed.retry} />
  }

  if (model.completed.status === TaskListsStatus.LOADING) {
    return <TaskLoadingRows />
  }

  if (model.completed.rows.length === 0) {
    return (
      <Text size="sm" c="dimmed" p="md">
        {t('tasks.list.noCompleted')}
      </Text>
    )
  }

  return (
    <ul className={styles.groupRows}>
      {model.completed.rows.map((task, index) => (
        <TaskListItemRow
          key={task.id}
          task={task}
          view={taskRowView(screen, TaskRowVariant.COMPLETED, index, model.completed.rows.length)}
          actions={screen.actions}
          onToggle={model.toggles.toggleTask}
          onOpen={screen.onOpen}
        />
      ))}
    </ul>
  )
}

/**
 * "Ukończone" starts collapsed and asks the server only after the first
 * expansion, because the completed rows are not part of the initial screen.
 */
export function TaskCompletedCard({ model, screen }: TaskCompletedCardProps): ReactElement {
  const { t } = useTranslation()

  return (
    <section className={styles.group} aria-label={t('tasks.list.completed')}>
      <CollapsibleHeader
        title={t('tasks.list.completed')}
        count={model.completed.total}
        expanded={model.completed.shown}
        onToggle={model.completed.shown ? model.completed.hide : model.completed.show}
      />
      {model.completed.shown ? <CompletedBody model={model} screen={screen} /> : null}
    </section>
  )
}
