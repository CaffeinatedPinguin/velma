import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskListResponse } from '../../../shared/api/generated/types'

export const NEW_TASK_LIST = 'new'

export type EditingTaskList = TaskListResponse | typeof NEW_TASK_LIST | null

export interface TaskListDialogsModel {
  readonly editing: EditingTaskList
  readonly deleting: TaskListResponse | null
  readonly notice: string | null
  readonly openNew: () => void
  readonly openRename: (list: TaskListResponse) => void
  readonly openDelete: (list: TaskListResponse) => void
  readonly closeEditor: () => void
  readonly closeNew: () => void
  readonly closeDelete: () => void
  readonly handleMissing: () => void
}

// A list removed or renamed elsewhere refreshes the catalog and closes the
// stale dialog, as the tags screen does for its catalog (spec 7).
export function useTaskListDialogs(): TaskListDialogsModel {
  const { t } = useTranslation()
  const [editing, setEditing] = useState<EditingTaskList>(null)
  const [deleting, setDeleting] = useState<TaskListResponse | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const openNew = (): void => {
    setNotice(null)
    setEditing(NEW_TASK_LIST)
  }

  return {
    editing,
    deleting,
    notice,
    openNew,
    openRename: (list) => {
      setNotice(null)
      setEditing(list)
    },
    openDelete: (list) => {
      setNotice(null)
      setDeleting(list)
    },
    closeEditor: () => {
      setEditing(null)
    },
    closeNew: () => {
      setEditing((current) => (current === NEW_TASK_LIST ? null : current))
    },
    closeDelete: () => {
      setDeleting(null)
    },
    handleMissing: () => {
      setNotice(t('tasks.error.task_list_not_found'))
      setEditing(null)
      setDeleting(null)
    },
  }
}
