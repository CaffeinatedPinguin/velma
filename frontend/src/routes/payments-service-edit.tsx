import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useMe } from '../features/auth'
import { PaymentsRoutePath, ServicesScreen, ServiceTargetKind } from '../features/payments'
import { appLayoutRoute } from './app'

function PaymentsServiceEditPage(): ReactElement | null {
  const me = useMe()
  const { serviceId } = paymentsServiceEditRoute.useParams()
  if (me.data === undefined) {
    return null
  }
  return (
    <ServicesScreen
      timeZone={me.data.timeZone}
      target={{ kind: ServiceTargetKind.EDIT, id: serviceId }}
    />
  )
}

export const paymentsServiceEditRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.SERVICE_EDIT,
  component: PaymentsServiceEditPage,
})
