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

interface TaskArchivedCardProps {
  readonly model: TaskScreenModel
  readonly screen: TaskRowScreen
}

function ArchivedBody({ model, screen }: TaskArchivedCardProps): ReactElement {
  const { t } = useTranslation()
  if (model.archived.status === TaskListsStatus.ERROR) {
    return <TaskLoadError message={t('tasks.taskLoadError')} onRetry={model.archived.retry} />
  }
  if (model.archived.status === TaskListsStatus.LOADING) {
    return <TaskLoadingRows />
  }
  if (model.archived.rows.length === 0) {
    return (
      <Text size="sm" c="dimmed" p="md">
        {t('tasks.list.noArchived')}
      </Text>
    )
  }
  return (
    <ul className={styles.groupRows}>
      {model.archived.rows.map((task, index) => (
        <TaskListItemRow
          key={task.id}
          task={task}
          view={taskRowView(screen, TaskRowVariant.ARCHIVED, index, model.archived.rows.length)}
          actions={screen.actions}
          onToggle={model.toggles.toggleTask}
          onOpen={screen.onOpen}
        />
      ))}
    </ul>
  )
}

/**
 * "Zarchiwizowane" starts collapsed like "Ukończone" and asks for the rows only
 * after the expansion. The row menu restores or deletes an archived task.
 */
export function TaskArchivedCard({ model, screen }: TaskArchivedCardProps): ReactElement {
  const { t } = useTranslation()
  const isPhone = useMediaQuery(MOBILE_QUERY)
  return (
    <section className={styles.group} aria-label={t('tasks.list.archived')}>
      <header className={styles.completedHeader}>
        <h2 className={styles.groupTitle}>{t('tasks.list.archived')}</h2>
        {model.archived.total === null ? null : (
          <span className={styles.completedCount}>
            <TaskCountText count={model.archived.total} />
          </span>
        )}
        <span className={styles.completedAction}>
          <Button
            variant="subtle"
            size="compact-sm"
            style={isPhone ? { minHeight: TOUCH_TARGET_REM } : undefined}
            onClick={model.archived.shown ? model.archived.hide : model.archived.show}
          >
            {model.archived.shown ? t('tasks.list.hideArchived') : t('tasks.list.showArchived')}
          </Button>
        </span>
      </header>
      {model.archived.shown ? <ArchivedBody model={model} screen={screen} /> : null}
    </section>
  )
}
