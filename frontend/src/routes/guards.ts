import { redirect } from '@tanstack/react-router'
import { SESSION_PROBE_META } from '../app/queryClient'
import { isUnauthorizedException } from '../shared/api'
import { meQueryOptions } from '../features/auth'
import { RoutePath } from '../shared/routing/paths'
import { sanitizeInternalRedirect } from '../shared/routing/sanitizeInternalRedirect'
import type { RouterContext } from './__root'

interface SessionGuardArgs {
  readonly context: RouterContext
  readonly location: { readonly href: string }
}

// Every guarded route proves the session first. A 401 becomes the login screen
// with the current path, so signing in returns the person to where they were;
// any other failure stays an error instead of impersonating an expired session.
function rethrowSessionError(error: unknown): never {
  if (error instanceof Error) {
    throw error
  }
  throw new Error('Session check failed', { cause: error })
}

export async function requireSession({ context, location }: SessionGuardArgs): Promise<void> {
  try {
    await context.queryClient.query({ ...meQueryOptions, meta: SESSION_PROBE_META })
  } catch (error) {
    if (!isUnauthorizedException(error)) {
      rethrowSessionError(error)
    }
    // `throw: true` makes the router throw the redirect without an explicit
    // `throw` of a non-Error value (the redirect is a Response, ADR 0006).
    redirect({
      throw: true,
      to: RoutePath.LOGIN,
      search: { redirectTo: sanitizeInternalRedirect(location.href), expired: '1' },
    })
  }
}
