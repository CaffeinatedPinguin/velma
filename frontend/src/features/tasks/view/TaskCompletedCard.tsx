import { Button, Text } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { MOBILE_QUERY, TOUCH_TARGET_REM } from '../../../shared/ui'
import { TaskListsStatus } from '../model'
import { TaskCountText } from '../rows/TaskCountText'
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
  const isPhone = useMediaQuery(MOBILE_QUERY)
  return (
    <section className={styles.group} aria-label={t('tasks.list.completed')}>
      <header className={styles.completedHeader}>
        <h2 className={styles.groupTitle}>{t('tasks.list.completed')}</h2>
        {model.completed.total === null ? null : (
          <span className={styles.completedCount}>
            <TaskCountText count={model.completed.total} />
          </span>
        )}
        <span className={styles.completedAction}>
          <Button
            variant="subtle"
            size="compact-sm"
            style={isPhone ? { minHeight: TOUCH_TARGET_REM } : undefined}
            onClick={model.completed.shown ? model.completed.hide : model.completed.show}
          >
            {model.completed.shown ? t('tasks.list.hideCompleted') : t('tasks.list.showCompleted')}
          </Button>
        </span>
      </header>
      {model.completed.shown ? <CompletedBody model={model} screen={screen} /> : null}
    </section>
  )
}
