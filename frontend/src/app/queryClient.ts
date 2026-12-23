import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import type { QueryCacheNotifyEvent } from '@tanstack/react-query'
import { meQueryKey } from '../features/auth'
import { isUnauthorizedException } from '../shared/api'
import type { GetMeResponse } from '../shared/api/generated/types'

// Only the route guard tags its own `me` fetch with this meta: the guard turns
// that 401 into a redirect itself, while every other query (including a later
// `useMe` retry) must go through the central handler below. The marker is
// per-fetch: an observer mounting on the same query replaces the query options
// and drops it, so a retry from a page is never mistaken for the guard probe.
export const SESSION_PROBE_META = { sessionProbe: true } as const

// Where the session of this tab ended. An expired session already ends at the
// login screen, while a replaced one still carries the answers of the previous
// person, so only the replacement drops the cache (see `createApp`).
export const SessionEndReason = {
  EXPIRED: 'expired',
  REPLACED: 'replaced',
} as const

export type SessionEndReason = (typeof SessionEndReason)[keyof typeof SessionEndReason]

type SessionEndListener = (reason: SessionEndReason) => void

interface QueryWithMeta {
  readonly meta: unknown
}

interface QueryWithKey {
  readonly queryKey: readonly unknown[]
}

function isSessionProbe(query: QueryWithMeta): boolean {
  if (typeof query.meta !== 'object' || query.meta === null) {
    return false
  }

  return (query.meta as { readonly sessionProbe?: unknown }).sessionProbe === true
}

// `me` is the single source of the session (ADR 0008). Another tab can sign in as
// somebody else, and the guarded shell keeps `me` re-probing whenever the tab
// returns to the foreground (features/auth/useSessionIdentityGuard.ts). A person
// identifier that differs from the one this tab already knows therefore means
// that every cached answer belongs to the previous person.
function isMeQuery(query: QueryWithKey): boolean {
  return (
    query.queryKey.length === meQueryKey.length &&
    meQueryKey.every((key, index) => query.queryKey[index] === key)
  )
}

function personIdOf(data: unknown): string | undefined {
  return (data as GetMeResponse | undefined)?.id
}

interface SessionIdentity {
  readonly noteAnswer: (data: unknown, query: QueryWithKey) => void
  readonly forgetOnClear: (event: QueryCacheNotifyEvent) => void
}

// The identity lives outside React: every `me` answer passes here, and a clear of
// the cache (sign-in, sign-out or the replacement itself) starts a new session,
// so the next answer is the first identity this tab learns again.
function createSessionIdentity(onSessionEnd?: SessionEndListener): SessionIdentity {
  let personId: string | undefined

  return {
    noteAnswer: (data, query) => {
      if (!isMeQuery(query)) {
        return
      }

      const next = personIdOf(data)

      if (next === undefined) {
        return
      }

      const replaced = personId !== undefined && personId !== next

      personId = next
      if (replaced) {
        onSessionEnd?.(SessionEndReason.REPLACED)
      }
    },
    forgetOnClear: (event) => {
      if (event.type === 'removed' && isMeQuery(event.query)) {
        personId = undefined
      }
    },
  }
}

// One place turns an ended session into navigation: a 401 from any query or
// mutation (other than the route guard's own probe) and a `me` answer of another
// person both report the end, so the app can drop the cache of a replaced person
// and open the login screen with the current path as the return target (ADR 0008,
// "Sesja i nawigacja").
export function createQueryClient(onSessionEnd?: SessionEndListener): QueryClient {
  const session = createSessionIdentity(onSessionEnd)
  const endSession = (error: unknown, skip: boolean): void => {
    if (!skip && isUnauthorizedException(error)) {
      onSessionEnd?.(SessionEndReason.EXPIRED)
    }
  }
  const client = new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        endSession(error, isSessionProbe(query))
      },
      onSuccess: session.noteAnswer,
    }),
    mutationCache: new MutationCache({
      onError: (error) => {
        endSession(error, false)
      },
    }),
    defaultOptions: {
      queries: {
        // A replaced session must not hide behind cached answers, so `me` opts
        // back in on its own (features/auth/useSessionIdentityGuard.ts).
        refetchOnWindowFocus: false,
        // A rejected session probe is an answer, not a transient failure: a
        // guarded route must reach the login screen without waiting for backoff.
        retry: false,
      },
    },
  })

  client.getQueryCache().subscribe(session.forgetOnClear)

  return client
}
