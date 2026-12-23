import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useMe } from '../features/auth'
import { PaymentsRoutePath, ServicesScreen, ServiceTargetKind } from '../features/payments'
import { appLayoutRoute } from './app'

function PaymentsServiceNewPage(): ReactElement | null {
  const me = useMe()
  if (me.data === undefined) {
    return null
  }
  return <ServicesScreen timeZone={me.data.timeZone} target={{ kind: ServiceTargetKind.NEW }} />
}

export const paymentsServiceNewRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.SERVICE_NEW,
  component: PaymentsServiceNewPage,
})
