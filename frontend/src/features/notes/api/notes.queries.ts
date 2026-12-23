import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  InfiniteData,
  QueryClient,
  UseInfiniteQueryResult,
  UseMutationResult,
  UseQueryResult,
} from '@tanstack/react-query'
import type {
  NoteAppendResponse,
  NoteListResponse,
  NoteRequest,
  NoteResponse,
  PageResponseNoteResponse,
  TagResponse,
} from '../../../shared/api/generated/types'
import {
  appendNote,
  createNote,
  deleteNote,
  fetchNotesPage,
  getNote,
  listAllNotes,
  listNoteLists,
  listNoteTags,
  patchNoteFlags,
  updateNote,
} from './notes.api'
import type { AppendNoteInput, NoteFlagInput, UpdateNoteInput } from './notes.api'
import { ACTIVE_ALL_FILTERS, ALL_NOTES_SCOPE, notesScopeKey } from '../model'
import type { NoteListFilters, NoteScope } from '../model'

/** One prefix for every note query; a write invalidates the list, details and lists. */
export const notesQueryKey = ['notes'] as const
const noteListsPrefix = [...notesQueryKey, 'note-lists'] as const
const noteTagsPrefix = [...notesQueryKey, 'tags'] as const

export const noteListsQueryKey = [...noteListsPrefix] as const
export const noteTagsQueryKey = [...noteTagsPrefix] as const
export const noteDetailQueryKey = (id: string) => [...notesQueryKey, 'detail', id] as const
export const notesListQueryKey = (scope: NoteScope, filters: NoteListFilters) =>
  [
    ...notesQueryKey,
    'list',
    notesScopeKey(scope),
    filters.archived,
    filters.filter,
    filters.sort,
  ] as const

export function invalidateNotes(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: notesQueryKey })
}

export function useNotes(
  scope: NoteScope,
  filters: NoteListFilters,
): UseInfiniteQueryResult<InfiniteData<PageResponseNoteResponse>> {
  return useInfiniteQuery({
    queryKey: notesListQueryKey(scope, filters),
    queryFn: ({ pageParam }) => fetchNotesPage(scope, filters, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.page + 1 < last.totalPages ? last.page + 1 : undefined),
  })
}

function newerNote(current: NoteResponse | undefined, incoming: NoteResponse): NoteResponse {
  if (current !== undefined && current.updatedAt > incoming.updatedAt) {
    return current
  }

  return incoming
}

export function useNote(id: string | undefined): UseQueryResult<NoteResponse> {
  const queryClient = useQueryClient()
  const key = noteDetailQueryKey(id ?? '')

  return useQuery({
    queryKey: key,
    queryFn: async () => {
      const fetched = await getNote(id ?? '')

      return newerNote(queryClient.getQueryData<NoteResponse>(key), fetched)
    },
    enabled: id !== undefined,
  })
}

export function useNoteLists(): UseQueryResult<NoteListResponse[]> {
  return useQuery({ queryKey: noteListsQueryKey, queryFn: listNoteLists })
}

export function useNoteTags(): UseQueryResult<TagResponse[]> {
  return useQuery({ queryKey: noteTagsQueryKey, queryFn: listNoteTags })
}

export function useAppendChoices(): UseQueryResult<NoteResponse[]> {
  return useQuery({
    queryKey: [...notesQueryKey, 'append-choices'],
    queryFn: () => listAllNotes(ALL_NOTES_SCOPE, ACTIVE_ALL_FILTERS),
  })
}

function storedNote(queryClient: QueryClient, note: NoteResponse): void {
  const key = noteDetailQueryKey(note.id)

  void queryClient.cancelQueries({ queryKey: key })
  queryClient.setQueryData<NoteResponse>(key, (current) => newerNote(current, note))
  void invalidateNotes(queryClient)
}

export function useCreateNote(): UseMutationResult<NoteResponse, Error, NoteRequest> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createNote,
    onSuccess: (note) => {
      storedNote(queryClient, note)
    },
  })
}

export function useUpdateNote(): UseMutationResult<NoteResponse, Error, UpdateNoteInput> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateNote,
    onSuccess: (note) => {
      storedNote(queryClient, note)
    },
  })
}

export function usePatchNoteFlags(): UseMutationResult<NoteResponse, Error, NoteFlagInput> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: patchNoteFlags,
    onSuccess: (note) => {
      storedNote(queryClient, note)
    },
  })
}

export function useDeleteNote(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteNote,
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: noteDetailQueryKey(id) })
      void invalidateNotes(queryClient)
    },
  })
}

export function useAppendNote(): UseMutationResult<NoteAppendResponse, Error, AppendNoteInput> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: appendNote,
    onSuccess: (result) => {
      storedNote(queryClient, result.note)
    },
  })
}
