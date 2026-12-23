import { Button, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '../../../shared/ui'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { DayTaskCard } from '../rows/DayTaskCard'
import { TaskItemRow } from '../rows/TaskItemRow'
import { TaskOccurrenceItemRow } from '../rows/TaskOccurrenceItemRow'
import { occurrenceKey } from '../rows/useTaskRowToggles'
import { TaskLoadingRows, TaskLoadError } from '../rows/TaskScreenStates'
import { TaskListsStatus } from '../model'
import { CollapsibleHeader } from '../rows/CollapsibleHeader'
import styles from '../screens.module.css'
import type { TodayScreenModel } from './useTodayScreen'

interface TodayGroupProps {
  readonly model: TodayScreenModel
  readonly today: string
  readonly onOpen: (task: TaskResponse) => void
  readonly onDelete: (task: TaskResponse) => void
}

function OverdueGroup({ model, today, onOpen, onDelete }: TodayGroupProps): ReactElement {
  const { t } = useTranslation()

  return (
    <DayTaskCard
      title={t('tasks.today.overdue')}
      count={model.overdue.length}
      tasks={model.overdue}
      row={{ today, onOpen, onDelete, toggles: model.toggles }}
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
    />
  )
}

function CurrentDayGroup({ model, today, onOpen, onDelete }: TodayGroupProps): ReactElement {
  const { t } = useTranslation()
  const undated = new Set(model.undated.map((task) => task.id))

  return (
    <DayTaskCard
      title={t('tasks.today.dueToday')}
      count={model.dueToday.length + model.undated.length + model.occurrenceCount}
      tasks={[...model.dueToday, ...model.undated]}
      row={{ today, onOpen, onDelete, toggles: model.toggles, undated }}
    >
      {model.occurrences.map(({ occurrence, task }) => (
        <TaskOccurrenceItemRow
          key={occurrenceKey(occurrence)}
          occurrence={occurrence}
          task={task}
          pending={model.toggles.pending}
          onToggle={model.toggles.toggleOccurrence}
          onOpen={onOpen}
          onDelete={onDelete}
        />
      ))}
    </DayTaskCard>
  )
}

function CompletedTodayBody({ model, today, onOpen, onDelete }: TodayGroupProps): ReactElement {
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
          onDelete={onDelete}
        />
      ))}
    </>
  )
}

function CompletedTodayGroup({ model, today, onOpen, onDelete }: TodayGroupProps): ReactElement {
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
          <CompletedTodayBody model={model} today={today} onOpen={onOpen} onDelete={onDelete} />
        </ul>
      ) : null}
    </section>
  )
}

export interface TodayContentProps {
  readonly model: TodayScreenModel
  readonly today: string
  readonly onOpen: (task: TaskResponse) => void
  readonly onDelete: (task: TaskResponse) => void
}

export function TodayContent({ model, today, onOpen, onDelete }: TodayContentProps): ReactElement {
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
    return <EmptyState title={t('tasks.today.emptyTitle')} message={t('tasks.today.emptyText')} />
  }

  return (
    <>
      {model.overdue.length === 0 ? null : (
        <OverdueGroup model={model} today={today} onOpen={onOpen} onDelete={onDelete} />
      )}
      {todayCount === 0 ? null : (
        <CurrentDayGroup model={model} today={today} onOpen={onOpen} onDelete={onDelete} />
      )}
      {completedCount === 0 ? null : (
        <CompletedTodayGroup model={model} today={today} onOpen={onOpen} onDelete={onDelete} />
      )}
    </>
  )
}
