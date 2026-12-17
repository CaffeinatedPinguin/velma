import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { UseQueryResult } from '@tanstack/react-query'
import { useEffect } from 'react'
import type { SearchResponse, TagResponse } from '../../../shared/api/generated/types'
import { isSearchQueryTooLong, isEmptySearchQuery, searchScopeKey } from '../model'
import type { SearchScope } from '../model'
import { listSearchTags, searchNotesAndTags } from './search.api'

export const searchQueryPrefix = ['search'] as const

export const searchResultsQueryKey = (query: string, scope: SearchScope) =>
  [...searchQueryPrefix, query.trim(), searchScopeKey(scope)] as const

export const searchTagsQueryKey = [...searchQueryPrefix, 'tag-catalog'] as const

export function useSearchResults(
  query: string,
  scope: SearchScope,
): UseQueryResult<SearchResponse> {
  const queryClient = useQueryClient()
  const trimmed = query.trim()
  const scopeKey = searchScopeKey(scope)
  useEffect(() => {
    const key = [...searchQueryPrefix, trimmed, scopeKey] as const
    return () => {
      void queryClient.cancelQueries({ queryKey: key, exact: true })
    }
  }, [queryClient, trimmed, scopeKey])
  const enabled = !isEmptySearchQuery(query) && !isSearchQueryTooLong(query)
  return useQuery({
    queryKey: searchResultsQueryKey(query, scope),
    queryFn: ({ signal }) => searchNotesAndTags(query, scope, signal),
    enabled,
  })
}

export function useSearchTagCatalog(enabled: boolean): UseQueryResult<TagResponse[]> {
  return useQuery({
    queryKey: searchTagsQueryKey,
    queryFn: listSearchTags,
    enabled,
  })
}
