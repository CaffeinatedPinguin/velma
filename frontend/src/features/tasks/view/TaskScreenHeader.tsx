import type { ReactElement, ReactNode } from 'react'
import { TaskListsStatus } from '../model'
import { TaskCountText } from '../rows/TaskCountText'
import { TaskSearchLink } from '../rows/TaskSearchLink'
import { PageHeader } from '../../../shared/ui'
import type { TaskScreenFilter, TaskScreenModel } from './taskScreenModel'

interface TaskScreenHeaderProps {
  readonly title: string
  readonly model: TaskScreenModel
  readonly action?: ReactNode
  readonly filter: TaskScreenFilter
}

/** The list title with its open count. */
export function TaskScreenHeader({
  title,
  model,
  action,
  filter,
}: TaskScreenHeaderProps): ReactElement {
  const ready = model.status === TaskListsStatus.READY

  return (
    <PageHeader
      title={title}
      titleAction={<TaskSearchLink listId={'listId' in filter ? filter.listId : undefined} />}
      meta={ready ? <TaskCountText count={model.open.length} /> : null}
      action={action}
    />
  )
}
