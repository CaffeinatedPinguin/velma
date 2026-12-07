import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDayHeading } from '../due/dueFormat'
import { TaskListsStatus } from '../model'
import { TaskGroupCard } from '../rows/TaskGroupCard'
import { TaskItemRow } from '../rows/TaskItemRow'
import { TaskOccurrenceItemRow } from '../rows/TaskOccurrenceItemRow'
import { TaskEmptyState, TaskLoadingRows, TaskLoadError } from '../rows/TaskScreenStates'
import { occurrenceKey } from '../rows/useTaskRowToggles'
import type { UpcomingDay } from './groupUpcoming'
import type { UpcomingScreenModel } from './useUpcomingScreen'

interface UpcomingDayCardProps {
  readonly day: UpcomingDay
  readonly model: UpcomingScreenModel
}

function UpcomingDayCard({ day, model }: UpcomingDayCardProps): ReactElement {
  const { i18n } = useTranslation()
  return (
    <TaskGroupCard title={formatDayHeading(day.date, i18n.language)} count={day.count}>
      {day.tasks.map((task) => (
        <TaskItemRow
          key={task.id}
          task={task}
          today={day.date}
          pending={model.toggles.pendingTaskId === task.id}
          onToggle={model.toggles.toggleTask}
        />
      ))}
      {day.occurrences.map(({ occurrence, task }) => (
        <TaskOccurrenceItemRow
          key={occurrenceKey(occurrence)}
          occurrence={occurrence}
          task={task}
          pending={model.toggles.pendingOccurrenceKey === occurrenceKey(occurrence)}
          onToggle={model.toggles.toggleOccurrence}
        />
      ))}
    </TaskGroupCard>
  )
}

interface UpcomingContentProps {
  readonly model: UpcomingScreenModel
}

export function UpcomingContent({ model }: UpcomingContentProps): ReactElement {
  const { t } = useTranslation()
  if (model.status === TaskListsStatus.ERROR) {
    return <TaskLoadError message={t('tasks.taskLoadError')} onRetry={model.retry} />
  }
  if (model.status === TaskListsStatus.LOADING) {
    return <TaskLoadingRows />
  }
  if (model.count === 0) {
    return (
      <TaskEmptyState
        title={t('tasks.upcoming.emptyTitle')}
        message={t('tasks.upcoming.emptyText')}
      />
    )
  }
  return (
    <>
      {model.days.map((day) => (
        <UpcomingDayCard key={day.date} day={day} model={model} />
      ))}
    </>
  )
}
