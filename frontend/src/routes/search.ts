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
