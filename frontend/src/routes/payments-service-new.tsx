import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useMe } from '../features/auth'
import { PaymentsRoutePath, ServicesScreen, ServiceTargetKind } from '../features/payments'
import { appLayoutRoute } from './app'
import { servicesSearchSchema } from './search'

function PaymentsServiceNewPage(): ReactElement | null {
  const me = useMe()
  const search = paymentsServiceNewRoute.useSearch()

  if (me.data === undefined) {
    return null
  }

  return (
    <ServicesScreen
      timeZone={me.data.timeZone}
      search={search}
      target={{ kind: ServiceTargetKind.NEW }}
    />
  )
}

export const paymentsServiceNewRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.SERVICE_NEW,
  validateSearch: (search: Record<string, unknown>) => servicesSearchSchema.parse(search),
  component: PaymentsServiceNewPage,
})
