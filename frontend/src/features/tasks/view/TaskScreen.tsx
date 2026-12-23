import { Stack } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'
import { useState } from 'react'
import { useBusinessDate } from '../../../shared/date'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { MoveDirection } from '../model'
import { TaskToggleAlert } from '../rows/TaskToggleAlert'
import styles from '../screens.module.css'
import { TaskEditorHost } from '../taskEditor/TaskEditorHost'
import { TaskDeleteDialog } from './TaskDeleteDialog'
import { TaskScreenHeader } from './TaskScreenHeader'
import { TaskQuickAdd } from './TaskQuickAdd'
import { TaskScreenAlerts } from './TaskScreenAlerts'
import { TaskScreenContent } from './TaskScreenContent'
import type { TaskScreenFilter, TaskScreenModel } from './taskScreenModel'
import { useTaskScreenModel } from './taskScreenModel'
import type { TaskRowActions } from './taskRowView'

export interface TaskScreenProps {
  readonly title: string
  readonly filter: TaskScreenFilter
  readonly timeZone: string
  readonly headerAction?: ReactNode
}

function rowActions(
  model: TaskScreenModel,
  onDelete: (task: TaskResponse) => void,
): TaskRowActions {
  return {
    onMoveUp: (task) => {
      model.order.moveTask(task, MoveDirection.UP)
    },
    onMoveDown: (task) => {
      model.order.moveTask(task, MoveDirection.DOWN)
    },
    onArchive: (task) => {
      model.archive.setArchived(task, true)
    },
    onRestore: (task) => {
      model.archive.setArchived(task, false)
    },
    onDelete,
  }
}

interface PendingDeleteProps {
  readonly task: TaskResponse | null
  readonly onDone: () => void
}

function PendingDelete({ task, onDone }: PendingDeleteProps): ReactElement | null {
  return task === null ? null : <TaskDeleteDialog task={task} onClose={onDone} onDeleted={onDone} />
}

/**
 * One list and the Inbox share this screen: the header, the quick add, the open
 * card and the collapsed completed and archived sections. The business day comes
 * from the profile zone, like Today and Upcoming (ADR 0008), and a row title
 * opens the same editor as on Today.
 */
export function TaskScreen({
  title,
  filter,
  timeZone,
  headerAction,
}: TaskScreenProps): ReactElement {
  const today = useBusinessDate(timeZone)
  const model = useTaskScreenModel(filter)
  const [deleting, setDeleting] = useState<TaskResponse | null>(null)
  const actions = rowActions(model, setDeleting)

  return (
    <TaskEditorHost timeZone={timeZone} today={today}>
      {(openTask) => (
        <Stack gap="md" className={styles.page}>
          <TaskScreenHeader title={title} model={model} action={headerAction} filter={filter} />
          <TaskQuickAdd filter={filter} />
          <TaskToggleAlert toggles={model.toggles} />
          <TaskScreenAlerts model={model} />
          <TaskScreenContent
            model={model}
            filter={filter}
            today={today}
            precisePointer={model.precisePointer}
            actions={actions}
            onOpen={openTask}
          />
          <PendingDelete
            task={deleting}
            onDone={() => {
              setDeleting(null)
            }}
          />
        </Stack>
      )}
    </TaskEditorHost>
  )
}
