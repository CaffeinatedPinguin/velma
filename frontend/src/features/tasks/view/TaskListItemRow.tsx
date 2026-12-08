import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { formatListTaskDue } from '../due/dueFormat'
import { TaskRow } from '../rows/TaskRow'
import type { TaskRowDrag, TaskRowToggle } from '../rows/TaskRow'
import { TaskRowState } from '../rows/taskRowState'
import { useSortableRow } from '../rows/useSortableRow'
import styles from '../screens.module.css'
import { TaskRowMenu } from './TaskRowMenu'
import { TaskRowVariant } from './taskRowView'
import type { TaskRowActions, TaskRowView } from './taskRowView'
import { useTaskRowMenuItems } from './useTaskRowMenuItems'
import { useTaskRowTag } from './useTaskRowTag'

export interface TaskListItemRowProps {
  readonly task: TaskResponse
  readonly view: TaskRowView
  readonly actions: TaskRowActions
  readonly onToggle: (task: TaskResponse, completed: boolean) => void
  readonly onOpen: (task: TaskResponse) => void
}

interface TaskListItemRowBodyProps extends TaskListItemRowProps {
  readonly drag?: TaskRowDrag | undefined
}

function rowToggle(
  task: TaskResponse,
  view: TaskRowView,
  completed: boolean,
  onToggle: (task: TaskResponse, completed: boolean) => void,
): TaskRowToggle | null {
  if (task.recurrence !== undefined && task.recurrence !== null) {
    return null
  }
  if (view.variant === TaskRowVariant.ARCHIVED) {
    return null
  }
  return {
    pending: view.pending,
    onToggle: () => {
      onToggle(task, !completed)
    },
  }
}

interface TaskRowMetaLineProps {
  readonly due: string | null
  readonly tag: string | null
}

function TaskRowMetaLine({ due, tag }: TaskRowMetaLineProps): ReactElement | null {
  if (due === null && tag === null) {
    return null
  }
  return (
    <>
      {tag === null ? null : (
        <span className={styles.taskTag} title={tag}>
          {tag}
        </span>
      )}
      {due === null ? null : <span className={styles.taskDue}>{due}</span>}
    </>
  )
}

function TaskListItemRowBody({
  task,
  view,
  actions,
  onToggle,
  onOpen,
  drag,
}: TaskListItemRowBodyProps): ReactElement {
  const { t, i18n } = useTranslation()
  const completed = task.completedAt !== undefined && task.completedAt !== null
  const items = useTaskRowMenuItems({ task, view, actions })
  const tag = useTaskRowTag(task.tagIds)
  const due = formatListTaskDue(task, view.today, i18n.language)
  return (
    <TaskRow
      task={task}
      meta={<TaskRowMetaLine due={due} tag={tag} />}
      overdue={task.overdue}
      state={completed ? TaskRowState.COMPLETED : TaskRowState.OPEN}
      toggle={rowToggle(task, view, completed, onToggle)}
      drag={drag}
      action={<TaskRowMenu label={t('tasks.row.menu', { title: task.title })} items={items} />}
      onOpen={() => {
        onOpen(task)
      }}
    />
  )
}

// A precise pointer drags an open row by its handle, a touch holds the row
// body; the same row keeps the menu, so keyboard and touch reorder it from there
// too (mockup).
function SortableTaskListItemRow(props: TaskListItemRowProps): ReactElement {
  const { t } = useTranslation()
  const sortable = useSortableRow(props.task, props.view.movePending)
  return (
    <TaskListItemRowBody
      {...props}
      drag={{
        ...sortable,
        label: t('tasks.taskDragHandle', { name: props.task.title }),
        disabled: props.view.movePending,
        viaBody: !props.view.precisePointer,
      }}
    />
  )
}

/** A row on the list screen; an open row also gets the drag controls and the order menu. */
export function TaskListItemRow(props: TaskListItemRowProps): ReactElement {
  return props.view.variant === TaskRowVariant.OPEN ? (
    <SortableTaskListItemRow {...props} />
  ) : (
    <TaskListItemRowBody {...props} />
  )
}
