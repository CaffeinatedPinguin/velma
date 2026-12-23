import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useMe } from '../features/auth'
import { PaymentsRoutePath, ServicesScreen, ServiceTargetKind } from '../features/payments'
import { appLayoutRoute } from './app'
import { servicesSearchSchema } from './search'

function PaymentsServiceEditPage(): ReactElement | null {
  const me = useMe()
  const search = paymentsServiceEditRoute.useSearch()
  const { serviceId } = paymentsServiceEditRoute.useParams()

  if (me.data === undefined) {
    return null
  }

  return (
    <ServicesScreen
      timeZone={me.data.timeZone}
      search={search}
      target={{ kind: ServiceTargetKind.EDIT, id: serviceId }}
    />
  )
}

export const paymentsServiceEditRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.SERVICE_EDIT,
  validateSearch: (search: Record<string, unknown>) => servicesSearchSchema.parse(search),
  component: PaymentsServiceEditPage,
})
