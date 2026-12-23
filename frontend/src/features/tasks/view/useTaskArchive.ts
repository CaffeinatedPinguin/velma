import { useState } from 'react'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { useArchiveTask, useRestoreTask } from '../api/taskCommands.queries'

export interface TaskArchiveIntent {
  readonly id: string
  readonly archived: boolean
}

function sameIntent(left: TaskArchiveIntent, right: TaskArchiveIntent): boolean {
  return left.id === right.id && left.archived === right.archived
}

export interface TaskArchiveModel {
  readonly failed: TaskArchiveIntent | null
  readonly pending: boolean
  readonly setArchived: (task: TaskResponse, archived: boolean) => void
  readonly retry: () => void
}

// Archiving and restoring share one failure slot: the screen shows it above the
// card with a retry that sends the same intent, and a pending request blocks the
// next one instead of dropping it.
export function useTaskArchive(): TaskArchiveModel {
  const archive = useArchiveTask()
  const restore = useRestoreTask()
  const [failed, setFailed] = useState<TaskArchiveIntent | null>(null)
  const pending = archive.isPending || restore.isPending

  const submit = (intent: TaskArchiveIntent): void => {
    if (pending) {
      return
    }

    const callbacks = {
      onSuccess: () => {
        setFailed((current) => (current !== null && sameIntent(current, intent) ? null : current))
      },
      onError: () => {
        setFailed(intent)
      },
    }

    if (intent.archived) {
      archive.mutate(intent.id, callbacks)

      return
    }

    restore.mutate(intent.id, callbacks)
  }

  return {
    failed,
    pending,
    setArchived: (task, archived) => {
      submit({ id: task.id, archived })
    },
    retry: () => {
      if (failed !== null) {
        submit(failed)
      }
    },
  }
}
