import { Button } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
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
}

function OverdueGroup({ model, today }: TodayGroupProps): ReactElement {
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
        />
      ))}
    </TaskGroupCard>
  )
}

function CurrentDayGroup({ model, today }: TodayGroupProps): ReactElement {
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
        />
      ))}
      {model.occurrences.map(({ occurrence, task }) => (
        <TaskOccurrenceItemRow
          key={occurrenceKey(occurrence)}
          occurrence={occurrence}
          task={task}
          pending={model.toggles.pending}
          onToggle={model.toggles.toggleOccurrence}
        />
      ))}
    </TaskGroupCard>
  )
}

export interface TodayContentProps {
  readonly model: TodayScreenModel
  readonly today: string
}

export function TodayContent({ model, today }: TodayContentProps): ReactElement {
  const { t } = useTranslation()
  if (model.status === TaskListsStatus.ERROR) {
    return <TaskLoadError message={t('tasks.taskLoadError')} onRetry={model.retry} />
  }
  if (model.status === TaskListsStatus.LOADING) {
    return <TaskLoadingRows />
  }
  if (model.overdue.length + model.dueToday.length + model.occurrences.length === 0) {
    return (
      <TaskEmptyState title={t('tasks.today.emptyTitle')} message={t('tasks.today.emptyText')} />
    )
  }
  return (
    <>
      {model.overdue.length === 0 ? null : <OverdueGroup model={model} today={today} />}
      {model.dueToday.length + model.occurrences.length === 0 ? null : (
        <CurrentDayGroup model={model} today={today} />
      )}
    </>
  )
}
