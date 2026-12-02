import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { LoginScreen } from '../features/auth'
import { RoutePath } from '../shared/routing/paths'
import { sanitizeInternalRedirect } from '../shared/routing/sanitizeInternalRedirect'
import { rootRoute } from './__root'

export interface LoginSearch {
  readonly redirectTo?: string
  readonly error?: boolean
  readonly expired?: '1'
}

function validateLoginSearch(search: Record<string, unknown>): LoginSearch {
  const result: {
    redirectTo?: string
    error?: boolean
    expired?: '1'
  } = {}
  if (typeof search.redirectTo === 'string') {
    result.redirectTo = sanitizeInternalRedirect(search.redirectTo)
  }
  if ('error' in search) {
    result.error = true
  }
  if (String(search.expired) === '1') {
    result.expired = '1'
  }
  return result
}

function LoginRouteComponent(): ReactElement {
  const search = loginRoute.useSearch()
  return (
    <LoginScreen
      redirectTo={search.redirectTo}
      providerError={search.error}
      expired={search.expired !== undefined}
    />
  )
}

export const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: RoutePath.LOGIN,
  validateSearch: validateLoginSearch,
  component: LoginRouteComponent,
})
