/** The routes of the payments module; the router, the sidebar and the links share them. */
export const PaymentsRoutePath = {
  MONTH: '/payments',
  SERVICES: '/payments/services',
  SERVICE_NEW: '/payments/services/new',
  SERVICE_DETAIL: '/payments/services/$serviceId',
  SERVICE_EDIT: '/payments/services/$serviceId/edit',
  METHODS: '/payments/methods',
  STATISTICS: '/payments/statistics',
  SETTLE: '/payments/settle',
  OCCURRENCE: '/payments/occurrences/$occurrenceId',
  OCCURRENCE_EDIT: '/payments/occurrences/$occurrenceId/edit',
} as const

export type PaymentsRoutePath = (typeof PaymentsRoutePath)[keyof typeof PaymentsRoutePath]

/** The part of the address every payments page shares; the module switcher keys on it. */
export const PAYMENTS_PREFIX = PaymentsRoutePath.MONTH

export function isPaymentsPath(pathname: string): boolean {
  return pathname === PAYMENTS_PREFIX || pathname.startsWith(`${PAYMENTS_PREFIX}/`)
}

/** The href of one service, for a link or a row. */
export function serviceHref(serviceId: string): string {
  return `${PaymentsRoutePath.SERVICES}/${encodeURIComponent(serviceId)}`
}

/** The href of one occurrence. */
export function occurrenceHref(occurrenceId: string): string {
  return `/payments/occurrences/${encodeURIComponent(occurrenceId)}`
}
