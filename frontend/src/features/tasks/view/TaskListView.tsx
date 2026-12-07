import type { ReactElement } from 'react'
import { useTaskList } from '../api/taskLists.queries'
import { TaskScreen } from './TaskScreen'

interface TaskListViewProps {
  readonly listId: string
  readonly timeZone: string
}

/**
 * The tasks of one list. The route guard has already loaded the list, so the
 * same query gives the header name without a second request.
 */
export function TaskListView({ listId, timeZone }: TaskListViewProps): ReactElement {
  const list = useTaskList(listId)
  return <TaskScreen title={list.data?.name ?? ''} filter={{ listId }} timeZone={timeZone} />
}
