import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query'
import type {
  GetLanguageResponse,
  GetTimeZoneResponse,
  SetLanguageRequest,
  SetLanguageResponse,
  SetTimeZoneRequest,
  SetTimeZoneResponse,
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

// Every date the application shows depends on the person's zone and the interface
// language comes from `me`, so changing either setting invalidates the whole cache
// instead of guessing the keys (for now the profile and the session list are the
// only queries). The profile feature cannot import the auth query key.
function invalidatePersonQueries(queryClient: ReturnType<typeof useQueryClient>): void {
  void queryClient.invalidateQueries()
}

export function useSetTimeZone(): UseMutationResult<
  SetTimeZoneResponse,
  Error,
  SetTimeZoneRequest
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: setTimeZone,
    onSuccess: () => {
      invalidatePersonQueries(queryClient)
    },
  })
}

export function useResetTimeZone(): UseMutationResult<void, Error, void> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: resetTimeZone,
    onSuccess: () => {
      invalidatePersonQueries(queryClient)
    },
  })
}

// The answer also carries what `me` reports as the effective language, so the
// cached `me` must be refetched; otherwise the next navigation would restore the
// previous one.
export function useSetLanguage(): UseMutationResult<
  SetLanguageResponse,
  Error,
  SetLanguageRequest
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: setLanguage,
    onSuccess: () => {
      invalidatePersonQueries(queryClient)
    },
  })
}

// The first-login default writes the detected language without refetching the
// whole person: the interface follows the stored language, and only the profile
// answer the language card reads has to change.
export function useStoreDetectedLanguage(): UseMutationResult<
  SetLanguageResponse,
  Error,
  SetLanguageRequest
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: setLanguage,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: profileLanguageQueryKey })
    },
  })
}

export function useResetLanguage(): UseMutationResult<void, Error, void> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: resetLanguage,
    onSuccess: () => {
      invalidatePersonQueries(queryClient)
    },
  })
}
