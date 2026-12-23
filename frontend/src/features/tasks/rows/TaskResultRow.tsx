import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { SearchTaskResponse } from '../../../shared/api/generated/types'
import { useActiveTaskLists, useArchivedTaskLists } from '../api/taskLists.queries'
import { formatListTaskDue } from '../due/dueFormat'
import styles from '../screens.module.css'
import { TaskRow } from './TaskRow'
import { TaskRowMetaLine } from './TaskRowMetaLine'
import { TaskRowState } from './taskRowState'

interface TaskResultRowProps {
  readonly task: SearchTaskResponse
  readonly today: string
  readonly onOpen: (taskId: string) => void
}

/** The list of a found task; null while its name is not known. */
function useListName(listId: string | null): string | null {
  const { t } = useTranslation()
  const active = useActiveTaskLists()
  const archived = useArchivedTaskLists()

  if (listId === null) {
    return t('tasks.inbox')
  }

  const lists = [...(active.data ?? []), ...(archived.data ?? [])]

  return lists.find((list) => list.id === listId)?.name ?? null
}

/**
 * A found task in the row of the task lists, without the box and the menu: the
 * search answer carries neither the priority nor the completion of a task.
 */
export function TaskResultRow({ task, today, onOpen }: TaskResultRowProps): ReactElement {
  const { t, i18n } = useTranslation()
  const listName = useListName(task.listId ?? null)
  const due = formatListTaskDue({ startDate: task.dueDay ?? null }, today, i18n.language)

  return (
    <TaskRow
      task={{ title: task.title, priority: 'NONE' }}
      meta={
        <>
          {task.archived ? (
            <span className={styles.taskTag}>{t('tasks.search.archivedTask')}</span>
          ) : null}
          <TaskRowMetaLine due={due} tag={listName} />
        </>
      }
      overdue={task.overdue}
      state={TaskRowState.OPEN}
      toggle={null}
      onOpen={() => {
        onOpen(task.id)
      }}
    />
  )
}
