import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useMe } from '../features/auth'
import { PaymentsRoutePath, ServicesScreen, ServiceTargetKind } from '../features/payments'
import { appLayoutRoute } from './app'
import { servicesSearchSchema } from './search'

function PaymentsServicesPage(): ReactElement | null {
  const me = useMe()
  const search = paymentsServicesRoute.useSearch()

  if (me.data === undefined) {
    return null
  }

  return (
    <ServicesScreen
      timeZone={me.data.timeZone}
      search={search}
      target={{ kind: ServiceTargetKind.NONE }}
    />
  )
}

export const paymentsServicesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.SERVICES,
  validateSearch: (search: Record<string, unknown>) => servicesSearchSchema.parse(search),
  component: PaymentsServicesPage,
})
