import { notFound, redirect } from '@tanstack/react-router'
import { SESSION_PROBE_META } from '../app/queryClient'
import { isNotFoundException, isUnauthorizedException } from '../shared/api'
import { meQueryOptions } from '../features/auth'
import { isNoteListId, noteListQueryOptions } from '../features/notes'
import { isTaskListId, taskListQueryOptions } from '../features/tasks'
import { RoutePath } from '../shared/routing/paths'
import { sanitizeInternalRedirect } from '../shared/routing/sanitizeInternalRedirect'
import type { GetMeResponse } from '../shared/api/generated/types'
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

async function signedInPerson({ context, location }: SessionGuardArgs): Promise<GetMeResponse> {
  try {
    return await context.queryClient.query({ ...meQueryOptions, meta: SESSION_PROBE_META })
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
    throw new Error('Unauthenticated redirect did not interrupt routing', { cause: error })
  }
}

export async function requireSession(args: SessionGuardArgs): Promise<void> {
  const person = await signedInPerson(args)
  const { location } = args
  const required = person.mustChangePassword
  const pathname = new URL(location.href, window.location.origin).pathname

  if (required && pathname !== RoutePath.CHANGE_PASSWORD) {
    redirect({
      throw: true,
      to: RoutePath.CHANGE_PASSWORD,
      search: { returnTo: sanitizeInternalRedirect(location.href) },
    })
  }
}

export async function requirePasswordChange({
  context,
  location,
}: SessionGuardArgs): Promise<void> {
  const person = await signedInPerson({ context, location })
  const required = person.mustChangePassword

  if (!required) {
    redirect({ throw: true, to: RoutePath.SETTINGS })
  }
}

interface TaskListGuardArgs {
  readonly context: RouterContext
  readonly params: { readonly listId: string }
}

// A missing, foreign or malformed list id shows the not-found state; a transport
// error stays an error instead of pretending the list does not exist (spec 2). The
// guard and the view share the query options, so a stale entry refetches
// instead of passing on a deleted or renamed row (round 4).
export async function requireTaskList({ context, params }: TaskListGuardArgs): Promise<void> {
  if (!isTaskListId(params.listId)) {
    notFound({ throw: true })
  }

  try {
    await context.queryClient.query(taskListQueryOptions(params.listId))
  } catch (error) {
    if (!isNotFoundException(error)) {
      rethrowRequestError(error)
    }

    notFound({ throw: true })
  }
}

interface NoteListGuardArgs {
  readonly context: RouterContext
  readonly params: { readonly listId: string }
}

// Same contract as the task list guard: a malformed or missing note list shows
// the not-found state, while a transport error stays an error.
export async function requireNoteList({ context, params }: NoteListGuardArgs): Promise<void> {
  if (!isNoteListId(params.listId)) {
    notFound({ throw: true })
  }

  try {
    await context.queryClient.query(noteListQueryOptions(params.listId))
  } catch (error) {
    if (!isNotFoundException(error)) {
      rethrowRequestError(error)
    }

    notFound({ throw: true })
  }
}
