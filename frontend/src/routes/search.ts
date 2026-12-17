import { z } from 'zod'
import { sanitizeInternalRedirect } from '../shared/routing/sanitizeInternalRedirect'

// Search values reach the route as strings, numbers or booleans (the router parses
// JSON in the address). A flag means `1` in any of those shapes; an absent or other
// value is dropped instead of failing the route, as before Zod (ADR 0008).
const searchFlag = z
  .preprocess((value) => String(value), z.literal('1'))
  .optional()
  .catch(undefined)

// `redirectTo` goes through the shared sanitizer before the login screen sees it;
// `error` keeps its presence flag and `expired` its `1` marker.
export const loginSearchSchema = z
  .object({
    redirectTo: z.string().optional().catch(undefined),
    error: z.unknown().optional(),
    expired: searchFlag,
  })
  .transform((search) => ({
    ...(search.redirectTo === undefined
      ? {}
      : { redirectTo: sanitizeInternalRedirect(search.redirectTo) }),
    ...(search.error === undefined ? {} : { error: true }),
    ...(search.expired === undefined ? {} : { expired: '1' }),
  }))

// The list screen opens its editor when the navigation asks for a new list.
export const listsSearchSchema = z
  .object({ new: searchFlag })
  .transform((search) => (search.new === undefined ? {} : { new: '1' }))

// The note list catalog opens its editor from the same `?new=1` navigation flag.
export const noteListsSearchSchema = z
  .object({ new: searchFlag })
  .transform((search) => (search.new === undefined ? {} : { new: '1' }))

// The list detail switch lives in the address, so a reload keeps the chosen view;
// the explicit parameter wins over the remembered list preference, and an
// unknown value is dropped instead of failing the route.
export const listDetailSearchSchema = z
  .object({ view: z.string().optional().catch(undefined) })
  .transform((search) => {
    if (search.view === 'kanban' || search.view === 'list') {
      return { view: search.view }
    }
    return {}
  })

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function isUuid(value: string): boolean {
  return UUID.test(value)
}

// The note detail opened from search names its note in the address, so a reload
// keeps the panel open; an unknown shape is dropped instead of failing the route.
export const noteViewSearchSchema = z
  .object({ note: z.string().optional().catch(undefined) })
  .transform((search) => {
    if (search.note !== undefined && isUuid(search.note)) {
      return { note: search.note }
    }
    return {}
  })

function inboxFlag(value: unknown): boolean {
  return value === '1' || value === 1 || value === true || value === 'true'
}

// The search address carries the query and the note scope; a list wins over the
// inbox so the API never receives both, and malformed values are dropped.
export const searchPageSearchSchema = z
  .object({
    q: z.string().optional().catch(undefined),
    listId: z.string().optional().catch(undefined),
    inbox: z.unknown().optional(),
  })
  .transform((search) => {
    const q = search.q !== undefined && search.q.trim() !== '' ? search.q : undefined
    const listId = search.listId !== undefined && isUuid(search.listId) ? search.listId : undefined
    const inbox = inboxFlag(search.inbox)
    return {
      ...(q === undefined ? {} : { q }),
      ...(listId === undefined ? {} : { listId }),
      ...(listId === undefined && inbox ? { inbox: '1' as const } : {}),
    }
  })
