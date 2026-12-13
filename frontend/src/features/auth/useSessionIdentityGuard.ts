import { useQuery } from '@tanstack/react-query'
import { meQueryOptions } from './api/auth.queries'

// `me` is the single source of the session (ADR 0008), but the query client keeps
// every other query from refetching when the window regains focus. Another tab
// can sign in as somebody else, so the guarded layout re-probes `me` every time
// the tab becomes visible again (the browser reports that as `visibilitychange`);
// the query client compares the person identifier and turns a difference into the
// expired-session path, so no redirect lives in a component effect.
export function useSessionIdentityGuard(): void {
  useQuery({
    ...meQueryOptions,
    // The guard proved the session when the shell mounted; this observer only
    // asks again after the tab was in the background.
    refetchOnMount: false,
    refetchOnWindowFocus: 'always',
  })
}
