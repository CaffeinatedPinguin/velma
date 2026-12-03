export const SessionsStatus = {
  LOADING: 'loading',
  READY: 'ready',
  ERROR: 'error',
} as const

export type SessionsStatus = (typeof SessionsStatus)[keyof typeof SessionsStatus]

export interface SessionSummary {
  readonly id: string
  readonly createdAt: string
  readonly lastUsedAt: string
  readonly ipAddress: string
  readonly userAgent: string
  readonly current: boolean
}

export interface SessionsViewProps {
  readonly status: SessionsStatus
  readonly timeZone: string
  readonly sessions?: readonly SessionSummary[] | undefined
  readonly onEndSession: (id: string) => void
  readonly onEndOtherSessions: () => void
  readonly onRetry?: (() => void) | undefined
  readonly showHeading?: boolean | undefined
}
