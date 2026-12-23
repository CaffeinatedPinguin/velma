import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query'
import type { ListMySessionsResponse } from '../../../shared/api/generated/types'
import { listMySessions, revokeMyOtherSessions, revokeMySession } from './sessions.api'

export const mySessionsQueryKey = ['sessions', 'mine'] as const

export const mySessionsQueryOptions = queryOptions({
  queryKey: mySessionsQueryKey,
  queryFn: listMySessions,
})

export function useMySessions(): UseQueryResult<ListMySessionsResponse> {
  return useQuery(mySessionsQueryOptions)
}

// Both actions refresh the list once the server confirms the revocation, so the
// screen never shows a session that no longer exists.
export function useRevokeMySession(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: revokeMySession,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: mySessionsQueryKey }),
  })
}

export function useRevokeMyOtherSessions(): UseMutationResult<void, Error, void> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: revokeMyOtherSessions,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: mySessionsQueryKey }),
  })
}
