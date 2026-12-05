import type { ReactElement } from 'react'
import type { TaskListRowProps } from '../model'
import { TaskListDesktopRow } from './TaskListDesktopRow'
import { TaskListTouchRow } from './TaskListTouchRow'

interface TaskListRowComponentProps extends TaskListRowProps {
  readonly precisePointer: boolean
}

// The pointer decides the presentation, not the data (ADR 0008): a handle
// draggable with a mouse, a held row body on touch.
export function TaskListRow({ precisePointer, ...row }: TaskListRowComponentProps): ReactElement {
  return precisePointer ? <TaskListDesktopRow {...row} /> : <TaskListTouchRow {...row} />
}
