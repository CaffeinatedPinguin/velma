import { Alert } from '@mantine/core'
import { IconAlertCircle, IconClock, IconInfoCircle } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { LoginStatus } from '../model'
import { screenNameKey } from '../screenName'
import { FieldIcon } from './FieldIcon'
import styles from './auth.module.css'

const ICON_SIZE = '1rem'
const SECONDS_PER_MINUTE = 60

const ERROR_KEY: Partial<Record<LoginStatus, string>> = {
  [LoginStatus.INVALID_CREDENTIALS]: 'auth.login.invalidCredentials',
  [LoginStatus.LOGIN_ERROR]: 'auth.login.loginError',
  [LoginStatus.OIDC_ERROR]: 'auth.login.providerError',
}

function RateLimitAlert({ seconds }: { readonly seconds: number }): ReactElement {
  const { t } = useTranslation()
  const time =
    seconds < SECONDS_PER_MINUTE
      ? t('auth.login.seconds', { count: seconds })
      : t('auth.login.minutes', { count: Math.ceil(seconds / SECONDS_PER_MINUTE) })
  const icon = (
    <FieldIcon label={t('auth.login.waitHint')}>
      <IconClock size={ICON_SIZE} />
    </FieldIcon>
  )
  return (
    <Alert color="yellow" role="alert" icon={icon}>
      {t('auth.login.rateLimited', { time })}
    </Alert>
  )
}

function SessionExpiredAlert({ redirectTo }: { readonly redirectTo?: string }): ReactElement {
  const { t } = useTranslation()
  const key = redirectTo === undefined ? null : screenNameKey(redirectTo)
  const icon = (
    <FieldIcon label={t('auth.login.infoHint')}>
      <IconInfoCircle size={ICON_SIZE} />
    </FieldIcon>
  )
  return (
    <Alert role="status" icon={icon} className={styles.info}>
      {key === null
        ? t('auth.login.sessionExpired.messageFallback')
        : t('auth.login.sessionExpired.message', { target: t(key) })}
    </Alert>
  )
}

interface LoginAlertsProps {
  readonly status: LoginStatus
  readonly redirectTo?: string | undefined
  readonly retrySeconds: number
}

export function LoginAlerts({
  status,
  redirectTo,
  retrySeconds,
}: LoginAlertsProps): ReactElement | null {
  const { t } = useTranslation()
  if (status === LoginStatus.RATE_LIMITED) {
    return <RateLimitAlert seconds={retrySeconds} />
  }
  if (status === LoginStatus.SESSION_EXPIRED) {
    return <SessionExpiredAlert {...(redirectTo === undefined ? {} : { redirectTo })} />
  }
  const key = ERROR_KEY[status]
  if (key === undefined) {
    return null
  }
  const icon = (
    <FieldIcon label={t('auth.login.errorHint')}>
      <IconAlertCircle size={ICON_SIZE} />
    </FieldIcon>
  )
  return (
    <Alert color="red" role="alert" icon={icon}>
      {t(key)}
    </Alert>
  )
}
