import { createRoute, useRouter } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { z } from 'zod'
import { sanitizeInternalRedirect } from '../shared/routing/sanitizeInternalRedirect'
import { ForcedPasswordChangeScreen } from '../features/auth'
import { RoutePath } from '../shared/routing/paths'
import { rootRoute } from './__root'
import { requirePasswordChange } from './guards'

function ChangePasswordPage(): ReactElement {
  const router = useRouter()
  const search = changePasswordRoute.useSearch()

  return (
    <ForcedPasswordChangeScreen
      onComplete={() => {
        router.history.push(search.returnTo)
      }}
    />
  )
}

const changePasswordSearchSchema = z
  .object({ returnTo: z.string().optional().catch(undefined) })
  .transform((search) => ({
    returnTo:
      search.returnTo === undefined ? RoutePath.TODAY : sanitizeInternalRedirect(search.returnTo),
  }))

export const changePasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: RoutePath.CHANGE_PASSWORD,
  validateSearch: (search: Record<string, unknown>) => changePasswordSearchSchema.parse(search),
  beforeLoad: requirePasswordChange,
  component: ChangePasswordPage,
})
