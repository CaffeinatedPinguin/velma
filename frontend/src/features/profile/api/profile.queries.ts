import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query'
import type {
  GetLanguageResponse,
  GetTimeZoneResponse,
  SetLanguageRequest,
  SetTimeZoneRequest,
} from '../../../shared/api/generated/types'
import {
  getLanguage,
  getTimeZone,
  resetLanguage,
  resetTimeZone,
  setLanguage,
  setTimeZone,
} from './profile.api'

export const profileTimeZoneQueryKey = ['profile', 'timeZone'] as const
export const profileLanguageQueryKey = ['profile', 'language'] as const

export const timeZoneQueryOptions = queryOptions({
  queryKey: profileTimeZoneQueryKey,
  queryFn: getTimeZone,
})

export const languageQueryOptions = queryOptions({
  queryKey: profileLanguageQueryKey,
  queryFn: getLanguage,
})

export function useTimeZone(enabled = true): UseQueryResult<GetTimeZoneResponse> {
  return useQuery({ ...timeZoneQueryOptions, enabled })
}

export function useLanguage(enabled = true): UseQueryResult<GetLanguageResponse> {
  return useQuery({ ...languageQueryOptions, enabled })
}

// Every date the application shows depends on the person's zone, so changing or
// resetting it invalidates the whole cache instead of guessing the keys (for now
// the profile and the session list are the only queries).
function invalidateDateDependentQueries(queryClient: ReturnType<typeof useQueryClient>): void {
  void queryClient.invalidateQueries()
}

export function useSetTimeZone(): UseMutationResult<
  GetTimeZoneResponse,
  Error,
  SetTimeZoneRequest
> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: setTimeZone,
    onSuccess: () => {
      invalidateDateDependentQueries(queryClient)
    },
  })
}

export function useResetTimeZone(): UseMutationResult<void, Error, void> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: resetTimeZone,
    onSuccess: () => {
      invalidateDateDependentQueries(queryClient)
    },
  })
}

// The server answers with the stored and effective language, so the cache takes
// that answer instead of fetching it again.
export function useSetLanguage(): UseMutationResult<
  GetLanguageResponse,
  Error,
  SetLanguageRequest
> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: setLanguage,
    onSuccess: (language) => {
      queryClient.setQueryData(profileLanguageQueryKey, language)
    },
  })
}

export function useResetLanguage(): UseMutationResult<void, Error, void> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: resetLanguage,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: profileLanguageQueryKey }),
  })
}
