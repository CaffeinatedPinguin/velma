import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import type {
  ChangeMyPasswordRequest,
  GetLoginOptionsResponse,
  GetMeResponse,
  LogInLocallyRequest,
} from '../../../shared/api/generated/types'
import { changeMyPassword, getLoginOptions, getMe, logInLocally, logout } from './auth.api'

export const loginOptionsQueryKey = ['auth', 'loginOptions'] as const
export const meQueryKey = ['auth', 'me'] as const

// The screenshot shows the server state as it is; a repeated probe would keep a
// guarded route on a spinner before the redirect to the login screen (ADR 0006).
export const loginOptionsQueryOptions = queryOptions({
  queryKey: loginOptionsQueryKey,
  queryFn: getLoginOptions,
})

export const meQueryOptions = queryOptions({
  queryKey: meQueryKey,
  queryFn: getMe,
})

export function useLoginOptions(): UseQueryResult<GetLoginOptionsResponse> {
  return useQuery(loginOptionsQueryOptions)
}

export function useMe(): UseQueryResult<GetMeResponse> {
  return useQuery(meQueryOptions)
}

export function useLocalLogin(): UseMutationResult<void, Error, LogInLocallyRequest> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: logInLocally,
    // A successful sign-in may start a different person's session in the same
    // tab, so no cached name or session list may survive. This mirrors the
    // sign-out path and covers both the route guard and the central 401 handler.
    onSuccess: () => {
      queryClient.clear()
    },
  })
}

export function useLogout(): UseMutationResult<void, Error, void> {
  const queryClient = useQueryClient()
  const router = useRouter()
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.clear()
      router.history.push('/logged-out')
    },
  })
}

export function useChangeMyPassword(): UseMutationResult<void, Error, ChangeMyPasswordRequest> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: changeMyPassword,
    gcTime: 0,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: meQueryKey })
    },
  })
}
