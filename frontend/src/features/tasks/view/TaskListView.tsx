import { Title } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTaskList } from '../api/taskLists.queries'

interface TaskListViewProps {
  readonly listId: string
}

// Tasks arrive in wave 2d; for now the view carries only the list title.
export function TaskListView({ listId }: TaskListViewProps): ReactElement {
  const list = useTaskList(listId)
  return <Title order={1}>{list.data?.name}</Title>
}
