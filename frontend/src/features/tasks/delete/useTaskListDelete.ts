import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { isNotFoundException } from '../../../shared/api'
import type { TaskListResponse } from '../../../shared/api/generated/types'
import { useDeleteTaskList } from '../api/taskLists.queries'

export interface TaskListDeleteModel {
  readonly error: string | null
  readonly pending: boolean
  readonly confirm: () => void
}

// The dialog only presents this state; a list removed elsewhere refreshes the
// catalog through the query hooks (spec 7).
export function useTaskListDelete(
  list: TaskListResponse,
  onDeleted: () => void,
  onMissing: () => void,
): TaskListDeleteModel {
  const { t } = useTranslation()
  const [error, setError] = useState<string | null>(null)
  const deleteList = useDeleteTaskList()

  return {
    error,
    pending: deleteList.isPending,
    confirm: () => {
      setError(null)
      deleteList.mutate(list.id, {
        onSuccess: onDeleted,
        onError: (failure) => {
          if (isNotFoundException(failure)) {
            onMissing()
            return
          }
          setError(t('tasks.deleteError'))
        },
      })
    },
  }
}
