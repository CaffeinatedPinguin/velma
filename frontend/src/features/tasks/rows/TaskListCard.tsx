import { Alert, Button } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskListResponse } from '../../../shared/api/generated/types'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import { TaskListsStatus } from '../model'
import type { TaskListCardView, TaskListRowActions } from '../model'
import styles from '../tasks.module.css'
import { TaskListCardHeader } from './TaskListCardHeader'
import { TaskListLoadingRows } from './TaskListLoadingRows'
import { TaskListRows } from './TaskListRows'

interface TaskListCardProps {
  readonly status: TaskListsStatus
  readonly lists: readonly TaskListResponse[]
  readonly view: TaskListCardView
  readonly onRetry: () => void
  readonly onCreate: () => void
  readonly actions: TaskListRowActions
  readonly onDrop: (activeId: string, overId: string) => void
}

export function TaskListCard({
  status,
  lists,
  view,
  onRetry,
  onCreate,
  actions,
  onDrop,
}: TaskListCardProps): ReactElement {
  const { t } = useTranslation()
  if (status === TaskListsStatus.ERROR) {
    return (
      <Alert color="red" title={t('tasks.loadError')}>
        <Button variant="default" onClick={onRetry} style={{ minHeight: TOUCH_TARGET_REM }}>
          {t('common.tryAgain')}
        </Button>
      </Alert>
    )
  }
  return (
    <section className={styles.card} aria-label={t('tasks.cardTitle')}>
      <TaskListCardHeader precisePointer={view.precisePointer} />
      {status === TaskListsStatus.LOADING ? (
        <TaskListLoadingRows isPhone={view.isPhone} />
      ) : (
        <TaskListRows
          lists={lists}
          isPhone={view.isPhone}
          precisePointer={view.precisePointer}
          movePending={view.movePending}
          archivePending={view.archivePending}
          onCreate={onCreate}
          actions={actions}
          onDrop={onDrop}
        />
      )}
    </section>
  )
}
