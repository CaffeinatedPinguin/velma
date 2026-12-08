import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { TaskGroupCard } from '../rows/TaskGroupCard'
import { TaskListItemRow } from './TaskListItemRow'
import type { TaskScreenModel } from './taskScreenModel'

interface TaskOpenCardProps {
  readonly model: TaskScreenModel
  readonly today: string
  readonly onOpen: (task: TaskResponse) => void
  readonly onDelete: (task: TaskResponse) => void
}

/** The "Otwarte" card: every open task of the list or of the Inbox, one row each. */
export function TaskOpenCard({ model, today, onOpen, onDelete }: TaskOpenCardProps): ReactElement {
  const { t } = useTranslation()
  return (
    <TaskGroupCard title={t('tasks.list.open')} count={model.open.length}>
      {model.open.map((task) => (
        <TaskListItemRow
          key={task.id}
          task={task}
          today={today}
          pending={model.toggles.pending}
          onToggle={model.toggles.toggleTask}
          onOpen={onOpen}
          onDelete={onDelete}
        />
      ))}
    </TaskGroupCard>
  )
}
