import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { TaskListsStatus } from '../model'
import { TaskCountText } from '../rows/TaskCountText'
import { TaskPageHeader } from './TaskPageHeader'
import type { TaskScreenModel } from './taskScreenModel'

interface TaskScreenHeaderProps {
  readonly title: string
  readonly model: TaskScreenModel
  readonly action?: ReactNode
}

/** The list title with its open count and, for a mouse, the drag hint. */
export function TaskScreenHeader({ title, model, action }: TaskScreenHeaderProps): ReactElement {
  const { t } = useTranslation()
  const ready = model.status === TaskListsStatus.READY
  return (
    <TaskPageHeader
      title={title}
      meta={ready ? <TaskCountText count={model.open.length} /> : null}
      action={action}
      hint={model.precisePointer && model.open.length > 1 ? t('tasks.dragHint') : undefined}
    />
  )
}
