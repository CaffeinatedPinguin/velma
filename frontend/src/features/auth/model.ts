export const LoginStatus = {
  IDLE: 'idle',
  SUBMITTING: 'submitting',
  INVALID_CREDENTIALS: 'invalid_credentials',
  LOGIN_ERROR: 'login_error',
  OIDC_ERROR: 'oidc_error',
  SESSION_EXPIRED: 'session_expired',
  RATE_LIMITED: 'rate_limited',
} as const

export type LoginStatus = (typeof LoginStatus)[keyof typeof LoginStatus]

export const LoggedOutReason = {
  THIS_DEVICE: 'this_device',
  OTHER_DEVICE: 'other_device',
} as const

export type LoggedOutReason = (typeof LoggedOutReason)[keyof typeof LoggedOutReason]

export interface LoginCredentials {
  readonly username: string
  readonly password: string
}

export interface LoginViewProps {
  readonly local: boolean
  readonly oidc: boolean
  readonly onSubmit: (credentials: LoginCredentials) => void
  readonly onOidc: () => void
  readonly status?: LoginStatus | undefined
  readonly redirectTo?: string | undefined
  /** Seconds until the server accepts another attempt; only with RATE_LIMITED. */
  readonly retrySeconds?: number | undefined
}

export interface LoggedOutViewProps {
  readonly reason: LoggedOutReason
  readonly onLogin: () => void
}
