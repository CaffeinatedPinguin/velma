import { useState } from 'react'
import type { TaskListResponse } from '../../../shared/api/generated/types'
import { useArchiveTaskList } from '../api/taskLists.queries'
import type { ArchiveTaskListInput } from '../api/taskLists.api'

export interface ListArchiveModel {
  readonly failed: ArchiveTaskListInput | null
  readonly pending: boolean
  readonly setArchived: (list: TaskListResponse, archived: boolean) => void
  readonly retry: () => void
}

// Archiving and restoring share one failure slot: the page shows it above the
// card with a retry that sends the same intent (spec 4, round 4).
export function useListArchive(): ListArchiveModel {
  const archive = useArchiveTaskList()
  const [failed, setFailed] = useState<ArchiveTaskListInput | null>(null)

  const submit = (input: ArchiveTaskListInput): void => {
    if (archive.isPending) {
      return
    }

    archive.mutate(input, {
      onSuccess: () => {
        setFailed(null)
      },
      onError: () => {
        setFailed(input)
      },
    })
  }

  return {
    failed,
    pending: archive.isPending,
    setArchived: (list, archived) => {
      submit({ id: list.id, archived })
    },
    retry: () => {
      if (failed !== null) {
        submit(failed)
      }
    },
  }
}
