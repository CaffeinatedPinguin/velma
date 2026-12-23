import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useMe } from '../features/auth'
import { MethodsScreen, PaymentsRoutePath } from '../features/payments'
import { appLayoutRoute } from './app'

function PaymentsMethodsPage(): ReactElement | null {
  const me = useMe()

  if (me.data === undefined) {
    return null
  }

  return <MethodsScreen timeZone={me.data.timeZone} />
}

export const paymentsMethodsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: PaymentsRoutePath.METHODS,
  component: PaymentsMethodsPage,
})
