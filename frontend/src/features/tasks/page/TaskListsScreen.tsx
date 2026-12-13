import { Stack } from '@mantine/core'
import type { ReactElement } from 'react'
import { ArchivedLists } from '../archived/ArchivedLists'
import { TaskListCard } from '../rows/TaskListCard'
import styles from '../tasks.module.css'
import { TaskListsAlerts } from './TaskListsAlerts'
import { TaskListsDialogs } from './TaskListsDialogs'
import { TaskListsHeader } from './TaskListsHeader'
import type { TaskListsScreenOptions } from './useTaskListsScreen'
import { useTaskListsScreen } from './useTaskListsScreen'

export function TaskListsScreen({
  newListFromSearch = false,
  onNewListClosed = () => undefined,
}: TaskListsScreenOptions): ReactElement {
  const model = useTaskListsScreen({ newListFromSearch, onNewListClosed })
  return (
    <Stack gap="md" className={styles.page}>
      <TaskListsHeader notice={model.notice} onCreate={model.openNew} />
      <TaskListsAlerts model={model} />
      <TaskListCard
        status={model.status}
        lists={model.activeLists}
        view={{
          isPhone: model.isPhone,
          precisePointer: model.precisePointer,
          movePending: model.movePending,
          archivePending: model.archivePending,
        }}
        onRetry={model.retryPage}
        onCreate={model.openNew}
        actions={model.actions}
        onDrop={model.dropList}
      />
      <ArchivedLists
        lists={model.archivedLists}
        status={model.archivedStatus}
        isPhone={model.isPhone}
        opened={model.archivedOpened}
        archivePending={model.archivePending}
        onToggle={model.toggleArchived}
        onRetry={model.retryArchivedLists}
        actions={model.archivedActions}
      />
      <TaskListsDialogs model={model} />
    </Stack>
  )
}
