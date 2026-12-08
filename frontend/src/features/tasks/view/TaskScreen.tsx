import { Stack } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'
import { useState } from 'react'
import { useBusinessDate } from '../../../shared/date'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { TaskToggleAlert } from '../rows/TaskToggleAlert'
import styles from '../screens.module.css'
import { TaskEditorHost } from '../taskEditor/TaskEditorHost'
import { TaskDeleteDialog } from './TaskDeleteDialog'
import { TaskListHeader } from './TaskListHeader'
import { TaskQuickAdd } from './TaskQuickAdd'
import { TaskScreenContent } from './TaskScreenContent'
import type { TaskScreenFilter } from './taskScreenModel'
import { useTaskScreenModel } from './taskScreenModel'

export interface TaskScreenProps {
  readonly title: string
  readonly filter: TaskScreenFilter
  readonly timeZone: string
  readonly headerAction?: ReactNode
}

/**
 * One list and the Inbox share this screen: the header, the quick add, the open
 * card and the collapsed completed section. The business day comes from the
 * profile zone, like Today and Upcoming (ADR 0008), and a row title opens the
 * same editor as on Today.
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
  return (
    <TaskEditorHost timeZone={timeZone} today={today}>
      {(openTask) => (
        <Stack gap="md" className={styles.page}>
          <TaskListHeader title={title} count={model.open.length} action={headerAction} />
          <TaskQuickAdd filter={filter} />
          <TaskToggleAlert toggles={model.toggles} />
          <TaskScreenContent
            model={model}
            filter={filter}
            today={today}
            onOpen={openTask}
            onDelete={setDeleting}
          />
          {deleting === null ? null : (
            <TaskDeleteDialog
              task={deleting}
              onClose={() => {
                setDeleting(null)
              }}
              onDeleted={() => {
                setDeleting(null)
              }}
            />
          )}
        </Stack>
      )}
    </TaskEditorHost>
  )
}
