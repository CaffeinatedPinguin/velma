import type { Query, QueryClient } from '@tanstack/react-query'
import { meQueryKey } from '../features/auth'
import { currentSession, subscribeSession } from '../features/vault'

/** Everything but the identity of the signed-in person may hold encrypted records. */
function holdsRecords(query: Query): boolean {
  return query.queryKey[0] !== meQueryKey[0]
}

async function forget(queryClient: QueryClient): Promise<void> {
  // A late answer must not bring the records back after the lock.
  await queryClient.cancelQueries({ predicate: holdsRecords })
  queryClient.getMutationCache().clear()
  await queryClient.resetQueries({ predicate: holdsRecords })
}

/** Reloads on unlock and drops everything fetched on lock. */
export function followPrivateSession(queryClient: QueryClient): void {
  let open = currentSession() !== null

  subscribeSession(() => {
    const next = currentSession() !== null

    if (next === open) {
      return
    }

    open = next
    if (next) {
      void queryClient.invalidateQueries({ predicate: holdsRecords })
    } else {
      void forget(queryClient)
    }
  })
}
