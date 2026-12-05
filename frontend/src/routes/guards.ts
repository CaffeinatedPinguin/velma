import { redirect } from '@tanstack/react-router'
import { SESSION_PROBE_META } from '../app/queryClient'
import { isNotFoundException, isUnauthorizedException } from '../shared/api'
import { meQueryOptions } from '../features/auth'
import { isTaskListId, taskListQueryOptions } from '../features/tasks'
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
function rethrowRequestError(error: unknown): never {
  if (error instanceof Error) {
    throw error
  }
  throw new Error('Request failed', { cause: error })
}

export async function requireSession({ context, location }: SessionGuardArgs): Promise<void> {
  try {
    await context.queryClient.query({ ...meQueryOptions, meta: SESSION_PROBE_META })
  } catch (error) {
    if (!isUnauthorizedException(error)) {
      rethrowRequestError(error)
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

interface TaskListGuardArgs {
  readonly context: RouterContext
  readonly params: { readonly listId: string }
}

// A missing, foreign or malformed list id returns to Today; a transport error
// stays an error instead of pretending the list does not exist (spec 2). The
// guard and the view share the query options, so a stale entry refetches
// instead of passing on a deleted or renamed row (round 4).
export async function requireTaskList({ context, params }: TaskListGuardArgs): Promise<void> {
  if (!isTaskListId(params.listId)) {
    redirect({ throw: true, to: RoutePath.HOME })
  }
  try {
    await context.queryClient.query(taskListQueryOptions(params.listId))
  } catch (error) {
    if (!isNotFoundException(error)) {
      rethrowRequestError(error)
    }
    redirect({ throw: true, to: RoutePath.HOME })
  }
}
