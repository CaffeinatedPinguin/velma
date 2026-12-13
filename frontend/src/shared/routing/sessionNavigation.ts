import { sanitizeInternalRedirect } from './sanitizeInternalRedirect'

/** The login search an expired or replaced session returns to. */
export interface ExpiredLoginSearch {
  readonly redirectTo: string
  readonly expired: '1'
}

// A session that ends or changes hands sends the person to the login screen
// with the current address as the return target (ADR 0008, "Sesja i nawigacja").
// The central 401 handler and the identity check of a tab share this shape, so
// neither can drift from the search parameters of the login route; the return
// target always passes the same sanitizer.
export function expiredLoginSearch(href: string): ExpiredLoginSearch {
  return { redirectTo: sanitizeInternalRedirect(href), expired: '1' }
}
