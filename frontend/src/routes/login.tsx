import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { LoginScreen } from '../features/auth'
import { RoutePath } from '../shared/routing/paths'
import { rootRoute } from './__root'
import { loginSearchSchema } from './search'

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
  validateSearch: (search: Record<string, unknown>) => loginSearchSchema.parse(search),
  component: LoginRouteComponent,
})
