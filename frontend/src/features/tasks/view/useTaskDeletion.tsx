import type { ReactElement } from 'react'
import { useState } from 'react'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { TaskDeleteDialog } from './TaskDeleteDialog'

export interface TaskDeletion {
  readonly request: (task: TaskResponse) => void
  /** The confirmation of the requested task; nothing while none is asked for. */
  readonly dialog: ReactElement | null
}

/** "Usuń" of a row menu: ask first, then delete. */
export function useTaskDeletion(): TaskDeletion {
  const [task, setTask] = useState<TaskResponse | null>(null)
  const done = (): void => {
    setTask(null)
  }

  return {
    request: setTask,
    dialog: task === null ? null : <TaskDeleteDialog task={task} onClose={done} onDeleted={done} />,
  }
}
