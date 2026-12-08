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
      count={model.dueToday.length + model.occurrenceCount}
    >
      {model.dueToday.map((task) => (
        <TaskItemRow
          key={task.id}
          task={task}
          today={today}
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
  return (
    <TaskGroupCard
      title={t('tasks.today.completedToday')}
      count={model.completed.total ?? 0}
      action={
        <Button
          variant="subtle"
          size="compact-sm"
          onClick={model.completed.shown ? model.completed.hide : model.completed.show}
        >
          {model.completed.shown ? t('tasks.list.hideCompleted') : t('tasks.list.showCompleted')}
        </Button>
      }
    >
      {model.completed.shown ? (
        <CompletedTodayBody model={model} today={today} onOpen={onOpen} />
      ) : null}
    </TaskGroupCard>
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
  const dayCount = model.overdue.length + model.dueToday.length + model.occurrences.length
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
      {model.dueToday.length + model.occurrences.length === 0 ? null : (
        <CurrentDayGroup model={model} today={today} onOpen={onOpen} />
      )}
      {completedCount === 0 ? null : (
        <CompletedTodayGroup model={model} today={today} onOpen={onOpen} />
      )}
    </>
  )
}
