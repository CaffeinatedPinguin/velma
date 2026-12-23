import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { RoutePath } from '../../../shared/routing/paths'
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
    // tab, so no cached name or session list may survive. The login options stay:
    // they describe the server, and the form on screen is drawn from them.
    onSuccess: () => {
      queryClient.removeQueries({
        predicate: (query) => query.queryKey.join() !== loginOptionsQueryKey.join(),
      })
      queryClient.getMutationCache().clear()
    },
  })
}

export function useLogout(): UseMutationResult<void, Error, void> {
  const queryClient = useQueryClient()
  const router = useRouter()

  return useMutation({
    mutationFn: logout,
    // The screen is left first: a cache cleared under it would ask for the session
    // again, and that 401 would send the person to the login screen instead.
    onSuccess: async () => {
      await router.navigate({ to: RoutePath.LOGGED_OUT })
      queryClient.clear()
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
