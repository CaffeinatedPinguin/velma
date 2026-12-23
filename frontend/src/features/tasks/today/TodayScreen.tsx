import { Stack } from '@mantine/core'
import type { ReactElement } from 'react'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { useBusinessDate } from '../../../shared/date'
import { TaskListsStatus } from '../model'
import styles from '../screens.module.css'
import { TaskEditorHost } from '../taskEditor/TaskEditorHost'
import { useTaskDeletion } from '../view/useTaskDeletion'
import { QuickAddTask } from './QuickAddTask'
import { TodayAlerts } from './TodayAlerts'
import { TodayContent } from './TodayContent'
import { TodayHeader } from './TodayHeader'
import { useTodayScreen } from './useTodayScreen'

export interface TodayScreenProps {
  readonly timeZone: string
  readonly initialTask?: TaskResponse | undefined
  readonly onClosed?: (() => void) | undefined
}

/**
 * "Dziś" reads the business date from the profile zone, never from the browser
 * clock (ADR 0008). The route passes the effective zone of the signed-in person.
 * The addressed task route opens the same inspector through `initialTask`.
 */
export function TodayScreen({ timeZone, initialTask, onClosed }: TodayScreenProps): ReactElement {
  const today = useBusinessDate(timeZone)
  const model = useTodayScreen(today)
  const deletion = useTaskDeletion()

  return (
    <TaskEditorHost timeZone={timeZone} today={today} initialTask={initialTask} onClosed={onClosed}>
      {(openTask) => (
        <Stack gap="md" className={styles.page}>
          <TodayHeader
            today={today}
            count={model.status === TaskListsStatus.READY ? model.count : null}
          />
          <QuickAddTask today={today} />
          <TodayAlerts model={model} />
          <TodayContent model={model} today={today} onOpen={openTask} onDelete={deletion.request} />
          {deletion.dialog}
        </Stack>
      )}
    </TaskEditorHost>
  )
}
