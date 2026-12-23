import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '../../../shared/ui'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { formatDayHeading } from '../due/dueFormat'
import { TaskListsStatus } from '../model'
import { DayTaskCard } from '../rows/DayTaskCard'
import { TaskOccurrenceItemRow } from '../rows/TaskOccurrenceItemRow'
import { TaskLoadingRows, TaskLoadError } from '../rows/TaskScreenStates'
import { occurrenceKey } from '../rows/useTaskRowToggles'
import type { UpcomingDay } from './groupUpcoming'
import type { UpcomingScreenModel } from './useUpcomingScreen'

interface UpcomingDayCardProps {
  readonly day: UpcomingDay
  readonly model: UpcomingScreenModel
  readonly onOpen: (task: TaskResponse) => void
  readonly onDelete: (task: TaskResponse) => void
}

function UpcomingDayCard({ day, model, onOpen, onDelete }: UpcomingDayCardProps): ReactElement {
  const { i18n } = useTranslation()

  return (
    <DayTaskCard
      title={formatDayHeading(day.date, i18n.language)}
      count={day.count}
      tasks={day.tasks}
      row={{ today: day.date, onOpen, onDelete, toggles: model.toggles }}
    >
      {day.occurrences.map(({ occurrence, task }) => (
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

interface UpcomingContentProps {
  readonly model: UpcomingScreenModel
  readonly onOpen: (task: TaskResponse) => void
  readonly onDelete: (task: TaskResponse) => void
}

export function UpcomingContent({ model, onOpen, onDelete }: UpcomingContentProps): ReactElement {
  const { t } = useTranslation()

  if (model.status === TaskListsStatus.ERROR) {
    return <TaskLoadError message={t('tasks.taskLoadError')} onRetry={model.retry} />
  }

  if (model.status === TaskListsStatus.LOADING) {
    return <TaskLoadingRows />
  }

  if (model.days.length === 0) {
    return (
      <EmptyState title={t('tasks.upcoming.emptyTitle')} message={t('tasks.upcoming.emptyText')} />
    )
  }

  return (
    <>
      {model.days.map((day) => (
        <UpcomingDayCard
          key={day.date}
          day={day}
          model={model}
          onOpen={onOpen}
          onDelete={onDelete}
        />
      ))}
    </>
  )
}
