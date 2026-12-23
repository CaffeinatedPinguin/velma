import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { QueryClient, UseMutationResult, UseQueryResult } from '@tanstack/react-query'
import { isNotFoundException } from '../../../shared/api'
import type {
  CreateTagResponse,
  TagRequest,
  TagResponse,
  UpdateTagResponse,
} from '../../../shared/api/generated/types'
import { createTag, deleteTag, listTagCatalog, updateTag } from './tags.api'
import type { UpdateTagInput } from './tags.api'

export const tagsQueryKey = ['tags', 'catalog'] as const

export const tagsQueryOptions = queryOptions({
  queryKey: tagsQueryKey,
  queryFn: listTagCatalog,
})

export function useTags(): UseQueryResult<TagResponse[]> {
  return useQuery(tagsQueryOptions)
}

// A tag edited or deleted elsewhere answers 404: refreshing the catalog turns
// the stale row into the truth, while the screen shows the message (spec 5).
function refreshWhenMissing(queryClient: QueryClient, error: Error): void {
  if (isNotFoundException(error)) {
    void queryClient.invalidateQueries({ queryKey: tagsQueryKey })
  }
}

export function useCreateTag(): UseMutationResult<CreateTagResponse, Error, TagRequest> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createTag,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tagsQueryKey }),
    onError: (error) => {
      refreshWhenMissing(queryClient, error)
    },
  })
}

export function useUpdateTag(): UseMutationResult<UpdateTagResponse, Error, UpdateTagInput> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateTag,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tagsQueryKey }),
    onError: (error) => {
      refreshWhenMissing(queryClient, error)
    },
  })
}

export function useDeleteTag(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteTag,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tagsQueryKey }),
    onError: (error) => {
      refreshWhenMissing(queryClient, error)
    },
  })
}
