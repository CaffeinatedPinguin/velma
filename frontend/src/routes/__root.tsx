import { useQuery } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { Outlet, createRootRouteWithContext } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { meQueryOptions } from '../features/auth'
import { useProfileLanguage } from '../features/profile'

export interface RouterContext {
  queryClient: QueryClient
}

export const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
})

function RootLayout(): ReactElement {
  // A guarded route already cached `me` before this layout mounted. Reading the
  // cached answer (without fetching) keeps the language bootstrap off the public
  // login screen and runs it only for a signed-in person.
  const me = useQuery({ ...meQueryOptions, enabled: false })
  useProfileLanguage(me.data !== undefined)
  return <Outlet />
}
