import { Stack } from '@mantine/core'
import type { ReactElement } from 'react'
import { useBusinessDate } from '../../../shared/date'
import { TaskListsStatus } from '../model'
import { TaskToggleAlert } from '../rows/TaskToggleAlert'
import styles from '../screens.module.css'
import { TaskEditorHost } from '../taskEditor/TaskEditorHost'
import { useTaskDeletion } from '../view/useTaskDeletion'
import { UpcomingContent } from './UpcomingContent'
import { UpcomingHeader } from './UpcomingHeader'
import { useUpcomingScreen } from './useUpcomingScreen'

export interface UpcomingScreenProps {
  readonly timeZone: string
}

/**
 * "Nadchodzące" uses the same business date and row behaviour as "Dziś"; only
 * the window and the day headings differ (ui-ux.md, "Nadchodzące").
 */
export function UpcomingScreen({ timeZone }: UpcomingScreenProps): ReactElement {
  const today = useBusinessDate(timeZone)
  const model = useUpcomingScreen(today)
  const deletion = useTaskDeletion()

  return (
    <TaskEditorHost timeZone={timeZone} today={today}>
      {(openTask) => (
        <Stack gap="md" className={styles.page}>
          <UpcomingHeader count={model.status === TaskListsStatus.READY ? model.count : null} />
          <TaskToggleAlert toggles={model.toggles} />
          <UpcomingContent model={model} onOpen={openTask} onDelete={deletion.request} />
          {deletion.dialog}
        </Stack>
      )}
    </TaskEditorHost>
  )
}
