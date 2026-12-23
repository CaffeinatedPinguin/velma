import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient, UseMutationResult } from '@tanstack/react-query'
import { ApiException, isNotFoundException } from '../../../shared/api'
import { ErrorCode } from '../../../shared/api/generated/enums'
import type {
  CreateNoteListRequest,
  CreateNoteListResponse,
  NoteListResponse,
  NoteResponse,
  UpdateNoteListResponse,
} from '../../../shared/api/generated/types'
import { noteDetailQueryKey, noteListsQueryKey, notesQueryKey } from '../api/notes.queries'
import { reorderNoteListsToPosition } from './model'
import {
  createNoteList,
  deleteNoteList,
  getNoteList,
  moveNoteList,
  moveNoteToList,
  updateNoteList,
} from './noteLists.api'
import type { MoveNoteInput, MoveNoteListInput, UpdateNoteListInput } from './noteLists.api'

export const noteListDetailQueryKey = (id: string) => [...noteListsQueryKey, 'detail', id] as const

const buildNoteListQueryOptions = (id: string) =>
  queryOptions({
    queryKey: noteListDetailQueryKey(id),
    queryFn: () => getNoteList(id),
  })

export function noteListQueryOptions(id: string): ReturnType<typeof buildNoteListQueryOptions> {
  return buildNoteListQueryOptions(id)
}

interface MoveNoteListContext {
  readonly previous: NoteListResponse[] | undefined
}

function refreshWhenMissing(queryClient: QueryClient, error: Error): void {
  if (isNotFoundException(error)) {
    void queryClient.invalidateQueries({ queryKey: noteListsQueryKey })
  }
}

export function useCreateNoteList(): UseMutationResult<
  CreateNoteListResponse,
  Error,
  CreateNoteListRequest
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createNoteList,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: noteListsQueryKey }),
    onError: (error) => {
      refreshWhenMissing(queryClient, error)
    },
  })
}

export function useUpdateNoteList(): UseMutationResult<
  UpdateNoteListResponse,
  Error,
  UpdateNoteListInput
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateNoteList,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: noteListsQueryKey }),
    onError: (error) => {
      refreshWhenMissing(queryClient, error)
    },
  })
}

export function useDeleteNoteList(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteNoteList,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: noteListsQueryKey }),
    onError: (error) => {
      refreshWhenMissing(queryClient, error)
    },
  })
}

function applyMoveResult(queryClient: QueryClient, data: NoteListResponse[] | undefined): void {
  if (Array.isArray(data)) {
    queryClient.setQueryData(noteListsQueryKey, data)
  }
}

export function useMoveNoteList(): UseMutationResult<
  NoteListResponse[],
  Error,
  MoveNoteListInput,
  MoveNoteListContext
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: moveNoteList,
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: noteListsQueryKey })
      const previous = queryClient.getQueryData<NoteListResponse[]>(noteListsQueryKey)

      if (previous !== undefined) {
        queryClient.setQueryData(
          noteListsQueryKey,
          reorderNoteListsToPosition(previous, input.id, input.targetPosition),
        )
      }

      return { previous }
    },
    onSuccess: (data) => {
      applyMoveResult(queryClient, data)
    },
    onError: (error, _input, context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(noteListsQueryKey, context.previous)
      }

      refreshWhenMissing(queryClient, error)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: noteListsQueryKey }),
  })
}

function storeMovedNote(queryClient: QueryClient, note: NoteResponse | undefined): void {
  if (note === undefined) {
    return
  }

  const key = noteDetailQueryKey(note.id)

  void queryClient.cancelQueries({ queryKey: key })
  queryClient.setQueryData(key, note)
}

function codeOf(error: Error): ErrorCode | null {
  return error instanceof ApiException ? error.code : null
}

function refreshAfterMoveError(queryClient: QueryClient, error: Error): Promise<void> | undefined {
  const code = codeOf(error)

  if (code === ErrorCode.NOTE_LIST_NOT_FOUND) {
    return queryClient.invalidateQueries({ queryKey: noteListsQueryKey })
  }

  if (code === ErrorCode.NOTE_ARCHIVED) {
    return queryClient.invalidateQueries({ queryKey: notesQueryKey, refetchType: 'all' })
  }

  return undefined
}

/**
 * Moving a note changes its source list, target list, details and every count.
 * Invalidate the whole notes prefix with `refetchType: 'all'` so cached but
 * inactive list scopes refresh too, not only the currently mounted view.
 */
export function useMoveNote(): UseMutationResult<NoteResponse, Error, MoveNoteInput> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: moveNoteToList,
    onSuccess: (note) => {
      storeMovedNote(queryClient, note)

      return queryClient.invalidateQueries({ queryKey: notesQueryKey, refetchType: 'all' })
    },
    onError: (error) => refreshAfterMoveError(queryClient, error),
  })
}
