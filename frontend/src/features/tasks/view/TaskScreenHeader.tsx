import type { ReactElement, ReactNode } from 'react'
import { TaskListsStatus } from '../model'
import { TaskCountText } from '../rows/TaskCountText'
import { TaskPageHeader } from './TaskPageHeader'
import type { TaskScreenModel } from './taskScreenModel'

interface TaskScreenHeaderProps {
  readonly title: string
  readonly model: TaskScreenModel
  readonly action?: ReactNode
}

/** The list title with its open count. */
export function TaskScreenHeader({ title, model, action }: TaskScreenHeaderProps): ReactElement {
  const ready = model.status === TaskListsStatus.READY
  return (
    <TaskPageHeader
      title={title}
      meta={ready ? <TaskCountText count={model.open.length} /> : null}
      action={action}
    />
  )
}
