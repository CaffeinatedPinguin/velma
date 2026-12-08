import { useRouter } from '@tanstack/react-router'
import type { UseMutationResult } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { ApiException, isUnauthorizedException } from '../../../shared/api'
import type { LogInLocallyRequest } from '../../../shared/api/generated/types'
import {
  SAFE_REDIRECT,
  sanitizeInternalRedirect,
} from '../../../shared/routing/sanitizeInternalRedirect'
import { useLocalLogin, useLoginOptions } from '../api/auth.queries'
import { LoginStatus } from '../model'
import type { LoginCredentials } from '../model'
import { OIDC_AUTHORIZATION_PATH } from '../paths'
import { LoginView } from './LoginView'
import { useRetryCountdown } from '../useRetryCountdown'

export interface LoginScreenProps {
  readonly redirectTo?: string | undefined
  readonly providerError?: boolean | undefined
  readonly expired?: boolean | undefined
}

type LocalLoginResult = UseMutationResult<void, Error, LogInLocallyRequest>

function retryAfterOf(error: Error): number | undefined {
  return error instanceof ApiException ? error.retryAfter : undefined
}

function statusOf(
  login: LocalLoginResult,
  providerError?: boolean,
  expired?: boolean,
): LoginStatus {
  if (login.isPending) {
    return LoginStatus.SUBMITTING
  }
  // An elapsed countdown returns the screen to the empty form.
  if (login.isError && retryAfterOf(login.error) === undefined) {
    return isUnauthorizedException(login.error)
      ? LoginStatus.INVALID_CREDENTIALS
      : LoginStatus.LOGIN_ERROR
  }
  if (providerError === true) {
    return LoginStatus.OIDC_ERROR
  }
  if (expired === true) {
    return LoginStatus.SESSION_EXPIRED
  }
  return LoginStatus.IDLE
}

function safeTarget(redirectTo?: string): string {
  return redirectTo === undefined ? SAFE_REDIRECT : sanitizeInternalRedirect(redirectTo)
}

// The container turns the presentational LoginView into the route behaviour:
// server availability, the local mutation, the redirect after success and the
// SSO hand-off. Every target passes through `sanitizeInternalRedirect`.
export function LoginScreen({
  redirectTo,
  providerError,
  expired,
}: LoginScreenProps): ReactElement {
  const router = useRouter()
  const options = useLoginOptions()
  const login = useLocalLogin()
  const target = redirectTo === undefined ? undefined : sanitizeInternalRedirect(redirectTo)
  const countdown = useRetryCountdown()
  const waiting = countdown.secondsLeft > 0

  function handleSubmit(credentials: LoginCredentials): void {
    login.mutate(credentials, {
      onSuccess: () => {
        router.history.push(safeTarget(target))
      },
      onError: (error) => {
        countdown.startFrom(retryAfterOf(error) ?? 0)
      },
    })
  }

  function handleOidc(): void {
    const redirect = encodeURIComponent(safeTarget(target))
    window.location.assign(`${OIDC_AUTHORIZATION_PATH}?redirectTo=${redirect}`)
  }

  return (
    <LoginView
      local={options.data?.local ?? false}
      oidc={options.data?.oidc ?? false}
      onSubmit={handleSubmit}
      onOidc={handleOidc}
      status={waiting ? LoginStatus.RATE_LIMITED : statusOf(login, providerError, expired)}
      retrySeconds={countdown.secondsLeft}
      redirectTo={target}
    />
  )
}
