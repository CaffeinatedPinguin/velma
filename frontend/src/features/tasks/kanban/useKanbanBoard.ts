import type { TaskResponse } from '../../../shared/api/generated/types'
import { useTasks } from '../api/tasks.queries'
import { screenStatus } from '../api/screenStatus'
import type { TaskListsStatus } from '../model'
import { useKanbanColumns, useKanbanTags } from './api/kanban.queries'
import { groupBoardColumns } from './model'
import type { BoardColumn } from './model'

export interface KanbanBoardData {
  readonly status: TaskListsStatus
  readonly columns: readonly BoardColumn[]
  readonly completed: readonly TaskResponse[]
  readonly completedStatus: TaskListsStatus
  readonly tagNames: ReadonlyMap<string, string>
  readonly retry: () => void
  readonly retryCompleted: () => void
}

/** The one read model of the board: columns, open cards, completed count and tag names. */
export function useKanbanBoard(listId: string, looseOrder: readonly string[]): KanbanBoardData {
  const columns = useKanbanColumns(listId)
  const tasks = useTasks({ state: 'OPEN', listId })
  const completed = useTasks({ state: 'COMPLETED', listId })
  const tags = useKanbanTags()
  const tagNames = new Map((tags.data ?? []).map((tag) => [tag.id, tag.name]))

  return {
    status: screenStatus([columns, tasks]),
    columns: groupBoardColumns(columns.data ?? [], tasks.data ?? [], looseOrder),
    completed: completed.data ?? [],
    completedStatus: screenStatus([completed]),
    tagNames,
    retry: () => {
      void columns.refetch()
      void tasks.refetch()
      void completed.refetch()
      void tags.refetch()
    },
    retryCompleted: () => {
      void completed.refetch()
    },
  }
}
