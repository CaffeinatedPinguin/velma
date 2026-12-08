import { Text, UnstyledButton } from '@mantine/core'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { TaskListsStatus } from '../model'
import { TaskLoadError, TaskLoadingRows } from '../rows/TaskScreenStates'
import styles from './kanban.module.css'

interface KanbanCompletedProps {
  readonly tasks: readonly TaskResponse[]
  readonly status: TaskListsStatus
  readonly onRetry: () => void
}

function CompletedBody({ tasks }: Pick<KanbanCompletedProps, 'tasks'>): ReactElement {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const toggle = open ? t('tasks.kanban.completedHide') : t('tasks.kanban.completedShow')

  return (
    <>
      <UnstyledButton
        className={styles.completedToggle}
        aria-expanded={open}
        onClick={() => {
          setOpen((current) => !current)
        }}
      >
        <span>{t('tasks.kanban.completed')}</span>
        <span className={styles.completedState}>{`${String(tasks.length)} · ${toggle}`}</span>
      </UnstyledButton>
      {open ? (
        <ul className={styles.completedList}>
          {tasks.map((task) => (
            <li key={task.id}>
              <Text size="sm" c="dimmed">
                {task.title}
              </Text>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  )
}

/**
 * "Ukończone poza tablicą" starts collapsed; a failed read shows the same retry
 * as the list's completed card instead of a misleading zero count.
 */
export function KanbanCompleted({ tasks, status, onRetry }: KanbanCompletedProps): ReactElement {
  const { t } = useTranslation()
  return (
    <div className={styles.completed}>
      {status === TaskListsStatus.ERROR ? (
        <TaskLoadError message={t('tasks.taskLoadError')} onRetry={onRetry} />
      ) : null}
      {status === TaskListsStatus.LOADING ? <TaskLoadingRows /> : null}
      {status === TaskListsStatus.READY ? <CompletedBody tasks={tasks} /> : null}
    </div>
  )
}
