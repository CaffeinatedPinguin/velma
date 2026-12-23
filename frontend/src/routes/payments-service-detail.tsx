import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useMe } from '../features/auth'
import { PaymentsRoutePath, ServicesScreen, ServiceTargetKind } from '../features/payments'
import { appLayoutRoute } from './app'

function PaymentsServiceDetailPage(): ReactElement | null {
  const me = useMe()
  const { serviceId } = paymentsServiceDetailRoute.useParams()
  if (me.data === undefined) {
    return null
  }
  return (
    <ServicesScreen
      timeZone={me.data.timeZone}
      target={{ kind: ServiceTargetKind.DETAIL, id: serviceId }}
    />
  )
}

export const paymentsServiceDetailRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.SERVICE_DETAIL,
  component: PaymentsServiceDetailPage,
})
