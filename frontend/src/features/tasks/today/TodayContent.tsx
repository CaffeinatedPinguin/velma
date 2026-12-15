import { Button, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { TaskGroupCard } from '../rows/TaskGroupCard'
import { TaskItemRow } from '../rows/TaskItemRow'
import { TaskOccurrenceItemRow } from '../rows/TaskOccurrenceItemRow'
import { occurrenceKey } from '../rows/useTaskRowToggles'
import { TaskEmptyState, TaskLoadingRows, TaskLoadError } from '../rows/TaskScreenStates'
import { TaskListsStatus } from '../model'
import { CollapsibleHeader } from '../rows/CollapsibleHeader'
import styles from '../screens.module.css'
import type { TodayScreenModel } from './useTodayScreen'

interface TodayGroupProps {
  readonly model: TodayScreenModel
  readonly today: string
  readonly onOpen: (task: TaskResponse) => void
}

function OverdueGroup({ model, today, onOpen }: TodayGroupProps): ReactElement {
  const { t } = useTranslation()
  return (
    <TaskGroupCard
      title={t('tasks.today.overdue')}
      count={model.overdue.length}
      overdue
      action={
        model.movableOverdue.length === 0 ? undefined : (
          <Button
            variant="subtle"
            size="compact-sm"
            loading={model.move.pending}
            onClick={() => {
              model.move.move(model.movableOverdue)
            }}
          >
            {t('tasks.today.moveOverdue')}
          </Button>
        )
      }
    >
      {model.overdue.map((task) => (
        <TaskItemRow
          key={task.id}
          task={task}
          today={today}
          pending={model.toggles.pending}
          onToggle={model.toggles.toggleTask}
          onOpen={onOpen}
        />
      ))}
    </TaskGroupCard>
  )
}

function CurrentDayGroup({ model, today, onOpen }: TodayGroupProps): ReactElement {
  const { t } = useTranslation()
  return (
    <TaskGroupCard
      title={t('tasks.today.dueToday')}
      count={model.dueToday.length + model.undated.length + model.occurrenceCount}
    >
      {[...model.dueToday, ...model.undated].map((task) => (
        <TaskItemRow
          key={task.id}
          task={task}
          today={today}
          noDateMark={model.undated.includes(task)}
          pending={model.toggles.pending}
          onToggle={model.toggles.toggleTask}
          onOpen={onOpen}
        />
      ))}
      {model.occurrences.map(({ occurrence, task }) => (
        <TaskOccurrenceItemRow
          key={occurrenceKey(occurrence)}
          occurrence={occurrence}
          task={task}
          pending={model.toggles.pending}
          onToggle={model.toggles.toggleOccurrence}
          onOpen={onOpen}
        />
      ))}
    </TaskGroupCard>
  )
}

function CompletedTodayBody({ model, today, onOpen }: TodayGroupProps): ReactElement {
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
    <>
      {model.completed.rows.map((task) => (
        <TaskItemRow
          key={task.id}
          task={task}
          today={today}
          pending={model.toggles.pending}
          onToggle={model.toggles.toggleTask}
          onOpen={onOpen}
        />
      ))}
    </>
  )
}

function CompletedTodayGroup({ model, today, onOpen }: TodayGroupProps): ReactElement {
  const { t } = useTranslation()
  const title = t('tasks.today.completedToday')
  return (
    <section className={styles.group} aria-label={title}>
      <CollapsibleHeader
        title={title}
        count={model.completed.total ?? 0}
        expanded={model.completed.shown}
        onToggle={model.completed.shown ? model.completed.hide : model.completed.show}
      />
      {model.completed.shown ? (
        <ul className={styles.groupRows}>
          <CompletedTodayBody model={model} today={today} onOpen={onOpen} />
        </ul>
      ) : null}
    </section>
  )
}

export interface TodayContentProps {
  readonly model: TodayScreenModel
  readonly today: string
  readonly onOpen: (task: TaskResponse) => void
}

export function TodayContent({ model, today, onOpen }: TodayContentProps): ReactElement {
  const { t } = useTranslation()
  if (model.status === TaskListsStatus.ERROR) {
    return <TaskLoadError message={t('tasks.taskLoadError')} onRetry={model.retry} />
  }
  if (model.status === TaskListsStatus.LOADING) {
    return <TaskLoadingRows />
  }
  const todayCount = model.dueToday.length + model.undated.length + model.occurrences.length
  const dayCount = model.overdue.length + todayCount
  const completedCount = model.completed.total ?? 0
  if (dayCount + completedCount === 0) {
    return (
      <TaskEmptyState title={t('tasks.today.emptyTitle')} message={t('tasks.today.emptyText')} />
    )
  }
  return (
    <>
      {model.overdue.length === 0 ? null : (
        <OverdueGroup model={model} today={today} onOpen={onOpen} />
      )}
      {todayCount === 0 ? null : <CurrentDayGroup model={model} today={today} onOpen={onOpen} />}
      {completedCount === 0 ? null : (
        <CompletedTodayGroup model={model} today={today} onOpen={onOpen} />
      )}
    </>
  )
}
