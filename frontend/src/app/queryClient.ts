import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { isUnauthorizedException } from '../shared/api'

// Only the route guard tags its own `me` fetch with this meta: the guard turns
// that 401 into a redirect itself, while every other query (including a later
// `useMe` retry) must go through the central handler below. The marker is
// per-fetch: an observer mounting on the same query replaces the query options
// and drops it, so a retry from a page is never mistaken for the guard probe.
export const SESSION_PROBE_META = { sessionProbe: true } as const

interface QueryWithMeta {
  readonly meta: unknown
}

function isSessionProbe(query: QueryWithMeta): boolean {
  if (typeof query.meta !== 'object' || query.meta === null) {
    return false
  }
  return (query.meta as { readonly sessionProbe?: unknown }).sessionProbe === true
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
        handleUnauthorized(error, isSessionProbe(query))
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
