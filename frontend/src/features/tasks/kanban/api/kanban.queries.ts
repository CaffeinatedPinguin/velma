import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  QueryClient,
  QueryKey,
  UseMutationResult,
  UseQueryOptions,
  UseQueryResult,
} from '@tanstack/react-query'
import type {
  KanbanColumnRequest,
  KanbanColumnResponse,
  MoveKanbanCardResponse,
  MoveKanbanColumnResponse,
  TagResponse,
  TaskResponse,
} from '../../../../shared/api/generated/types'
import { taskListsQueryKey, tasksQueryKey } from '../../api/tasks.queries'
import {
  createKanbanColumn,
  deleteKanbanCard,
  deleteKanbanColumn,
  listKanbanColumns,
  listKanbanTags,
  moveKanbanCard,
  moveKanbanColumn,
  renameKanbanColumn,
} from './kanban.api'
import type { RenameKanbanColumnInput } from './kanban.api'
import type { CardMoveIntent } from '../model'
import { applyCardMove } from '../model'

/** One prefix for the board, the tag names and the card/column writes. */
export const kanbanQueryKey = ['kanban'] as const

export const kanbanColumnsQueryKey = (listId: string) =>
  [...kanbanQueryKey, 'columns', listId] as const
export const kanbanTagsQueryKey = [...kanbanQueryKey, 'tags'] as const

type ColumnsQueryOptions = UseQueryOptions<
  KanbanColumnResponse[],
  Error,
  KanbanColumnResponse[],
  ReturnType<typeof kanbanColumnsQueryKey>
>

export function kanbanColumnsQueryOptions(listId: string): ColumnsQueryOptions {
  return queryOptions({
    queryKey: kanbanColumnsQueryKey(listId),
    queryFn: () => listKanbanColumns(listId),
  })
}

export const kanbanTagsQueryOptions = queryOptions({
  queryKey: kanbanTagsQueryKey,
  queryFn: listKanbanTags,
})

export function useKanbanColumns(listId: string): UseQueryResult<KanbanColumnResponse[]> {
  return useQuery(kanbanColumnsQueryOptions(listId))
}

/** The columns of the task's list; no list means no request and no column property. */
export function useTaskColumns(listId: string | null): UseQueryResult<KanbanColumnResponse[]> {
  return useQuery({
    ...kanbanColumnsQueryOptions(listId ?? ''),
    enabled: listId !== null,
  })
}

export function useKanbanTags(): UseQueryResult<TagResponse[]> {
  return useQuery(kanbanTagsQueryOptions)
}

function invalidateColumns(queryClient: QueryClient, listId: string): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: kanbanColumnsQueryKey(listId) })
}

export function useCreateKanbanColumn(
  listId: string,
): UseMutationResult<KanbanColumnResponse, Error, KanbanColumnRequest> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request) => createKanbanColumn(listId, request),
    onSuccess: () => invalidateColumns(queryClient, listId),
  })
}

export interface RenameColumnVariables {
  readonly columnId: string
  readonly request: KanbanColumnRequest
}

export function useRenameKanbanColumn(
  listId: string,
): UseMutationResult<KanbanColumnResponse, Error, RenameColumnVariables> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (variables) => {
      const input: RenameKanbanColumnInput = { listId, ...variables }

      return renameKanbanColumn(input)
    },
    onSuccess: () => invalidateColumns(queryClient, listId),
  })
}

export function useDeleteKanbanColumn(listId: string): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (columnId) => deleteKanbanColumn(listId, columnId),
    // The server moves the column tasks to "Bez kolumny", so the cards refresh too.
    onSuccess: () => {
      void invalidateColumns(queryClient, listId)
      void queryClient.invalidateQueries({ queryKey: tasksQueryKey })
    },
  })
}

export interface MoveColumnVariables {
  readonly columnId: string
  readonly targetPosition: number
}

export function useMoveKanbanColumn(
  listId: string,
): UseMutationResult<MoveKanbanColumnResponse, Error, MoveColumnVariables> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (variables) => moveKanbanColumn({ listId, ...variables }),
    onSuccess: () => invalidateColumns(queryClient, listId),
  })
}

type PreviousQueries = readonly (readonly [QueryKey, TaskResponse[] | undefined])[]

interface CardMoveContext {
  readonly previous: PreviousQueries
  readonly restoreOrder: (() => void) | undefined
}

/**
 * A card move changes the board before the request settles; a failure puts the
 * previous cache back and the board keeps the intent for "Ponów przeniesienie".
 */
export function useMoveKanbanCard(
  updateOrder: (intent: CardMoveIntent) => (() => void) | undefined,
): UseMutationResult<MoveKanbanCardResponse, Error, CardMoveIntent, CardMoveContext> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (intent) =>
      moveKanbanCard({
        taskId: intent.taskId,
        request: { kanbanColumnId: intent.columnId, targetPosition: intent.targetPosition },
      }),
    onMutate: async (intent) => {
      // Only the task list cache holds rows; the count and occurrence keys must
      // stay untouched, or the first board render after the list view breaks.
      await queryClient.cancelQueries({ queryKey: taskListsQueryKey })
      const previous = queryClient.getQueriesData<TaskResponse[]>({ queryKey: taskListsQueryKey })

      queryClient.setQueriesData<TaskResponse[]>({ queryKey: taskListsQueryKey }, (tasks) =>
        tasks === undefined ? tasks : applyCardMove(tasks, intent),
      )

      return { previous, restoreOrder: updateOrder(intent) }
    },
    onError: (_error, _intent, context) => {
      if (context !== undefined) {
        context.restoreOrder?.()
        for (const [key, data] of context.previous) {
          queryClient.setQueryData(key, data)
        }
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: tasksQueryKey }),
  })
}

export function useDeleteKanbanCard(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteKanbanCard,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tasksQueryKey }),
  })
}
