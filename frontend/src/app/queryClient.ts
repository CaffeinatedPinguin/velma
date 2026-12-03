import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { meQueryKey } from '../features/auth'
import { isUnauthorizedException } from '../shared/api'

function isSessionProbe(queryKey: readonly unknown[]): boolean {
  if (queryKey.length !== meQueryKey.length) {
    return false
  }
  return meQueryKey.every((part, index) => queryKey[index] === part)
}

// One place turns an expired session into navigation: a 401 from any query or
// mutation (other than the route guard's `me` probe, which redirects itself)
// sends the person to the login screen with the current path as the return
// target (ADR 0008, "Sesja i nawigacja").
export function createQueryClient(onUnauthorized?: () => void): QueryClient {
  const handleUnauthorized = (error: unknown, skip: boolean): void => {
    if (!skip && isUnauthorizedException(error)) {
      onUnauthorized?.()
    }
  }

  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        handleUnauthorized(error, isSessionProbe(query.queryKey))
      },
    }),
    mutationCache: new MutationCache({
      onError: (error) => {
        handleUnauthorized(error, false)
      },
    }),
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        // A rejected session probe is an answer, not a transient failure: a
        // guarded route must reach the login screen without waiting for backoff.
        retry: false,
      },
    },
  })
}
