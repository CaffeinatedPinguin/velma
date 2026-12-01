import { QueryClient } from '@tanstack/react-query'

export function createQueryClient(): QueryClient {
  return new QueryClient({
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
