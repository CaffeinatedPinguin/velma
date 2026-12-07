import { Alert, Button, Divider, PasswordInput, Stack, Text, TextInput, Title } from '@mantine/core'
import type { ReactElement, SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import { LoginStatus } from '../model'
import type { LoginViewProps } from '../model'
import { AuthCard } from './AuthCard'
import { useLoginView } from '../useLoginView'

interface HeaderProps {
  readonly expired: boolean
}

function LoginHeader({ expired }: HeaderProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Stack gap="md">
      <Stack gap={4}>
        <Text fw={600} size="xl">
          {t('common.appName')}
        </Text>
        <Text c="dimmed" size="sm">
          {t('common.tagline')}
        </Text>
      </Stack>
      <div>
        <Title order={1}>
          {expired ? t('auth.login.sessionExpired.heading') : t('auth.login.heading')}
        </Title>
        <Text c="dimmed" size="sm">
          {t('auth.login.subtitle')}
        </Text>
      </div>
    </Stack>
  )
}

interface AlertsProps {
  readonly status: LoginStatus
  readonly redirectTo?: string | undefined
}

function LoginAlerts({ status, redirectTo }: AlertsProps): ReactElement | null {
  const { t } = useTranslation()
  const target = redirectTo

  if (status === LoginStatus.INVALID_CREDENTIALS) {
    return (
      <Alert color="red" role="alert">
        {t('auth.login.invalidCredentials')}
      </Alert>
    )
  }
  if (status === LoginStatus.LOGIN_ERROR) {
    return (
      <Alert color="red" role="alert">
        {t('auth.login.loginError')}
      </Alert>
    )
  }
  if (status === LoginStatus.OIDC_ERROR) {
    return (
      <Alert color="red" role="alert">
        {t('auth.login.providerError')}
      </Alert>
    )
  }
  if (status === LoginStatus.SESSION_EXPIRED) {
    return (
      <Alert color="blue" role="status">
        {target === undefined
          ? t('auth.login.sessionExpired.messageFallback')
          : t('auth.login.sessionExpired.message', { target })}
      </Alert>
    )
  }
  return null
}

interface CredentialsProps {
  readonly username: string
  readonly password: string
  readonly disabled: boolean
  readonly invalid: boolean
  readonly onUsernameChange: (value: string) => void
  readonly onPasswordChange: (value: string) => void
}

function CredentialsFields(props: CredentialsProps): ReactElement {
  const { t } = useTranslation()
  const { username, password, disabled, invalid, onUsernameChange, onPasswordChange } = props
  return (
    <>
      <TextInput
        label={t('auth.login.username')}
        name="username"
        autoComplete="username"
        placeholder={t('auth.login.usernamePlaceholder')}
        value={username}
        onChange={(event) => {
          onUsernameChange(event.currentTarget.value)
        }}
        disabled={disabled}
        error={invalid}
        aria-invalid={invalid}
      />
      <PasswordInput
        label={t('auth.login.password')}
        name="password"
        autoComplete="current-password"
        placeholder={t('auth.login.passwordPlaceholder')}
        value={password}
        onChange={(event) => {
          onPasswordChange(event.currentTarget.value)
        }}
        disabled={disabled}
        error={invalid}
        aria-invalid={invalid}
        visibilityToggleFocusable
        visibilityToggleButtonProps={{
          style: { minHeight: TOUCH_TARGET_REM, minWidth: TOUCH_TARGET_REM },
        }}
      />
    </>
  )
}

interface LocalLoginFormProps extends CredentialsProps {
  readonly submitting: boolean
  readonly onSubmit: (event: SyntheticEvent<HTMLFormElement>) => void
}

function LocalLoginForm(props: LocalLoginFormProps): ReactElement {
  const { t } = useTranslation()
  const { submitting, onSubmit } = props
  return (
    <form onSubmit={onSubmit} aria-busy={submitting}>
      <Stack gap="sm">
        <CredentialsFields {...props} disabled={submitting} />
        <Button
          type="submit"
          fullWidth
          loading={submitting}
          disabled={submitting}
          style={{ minHeight: TOUCH_TARGET_REM }}
        >
          {submitting ? t('auth.login.submitting') : t('auth.login.submit')}
        </Button>
      </Stack>
    </form>
  )
}

interface SsoButtonProps {
  readonly label: string
  readonly disabled: boolean
  readonly onClick: () => void
}

function SsoButton({ label, disabled, onClick }: SsoButtonProps): ReactElement {
  return (
    <Button
      type="button"
      variant="default"
      fullWidth
      onClick={onClick}
      disabled={disabled}
      style={{ minHeight: TOUCH_TARGET_REM }}
    >
      {label}
    </Button>
  )
}

function UnavailableNotice(): ReactElement {
  const { t } = useTranslation()
  return (
    <Alert color="yellow" role="alert">
      {t('auth.login.unavailable')}
    </Alert>
  )
}

export function LoginView(props: LoginViewProps): ReactElement {
  const { t } = useTranslation()
  const view = useLoginView(props)
  const status = props.status ?? LoginStatus.IDLE
  const ssoLabel =
    status === LoginStatus.OIDC_ERROR ? t('auth.login.ssoRetry') : t('auth.login.sso')

  return (
    <AuthCard>
      <Stack gap="md">
        <LoginHeader expired={view.expired} />
        <LoginAlerts status={status} redirectTo={props.redirectTo} />
        {props.local ? (
          <LocalLoginForm
            username={view.username}
            password={view.password}
            invalid={view.invalid}
            disabled={view.submitting}
            submitting={view.submitting}
            onUsernameChange={view.handleUsernameChange}
            onPasswordChange={view.handlePasswordChange}
            onSubmit={view.handleSubmit}
          />
        ) : null}
        {props.local && props.oidc ? (
          <Divider label={t('auth.login.divider')} labelPosition="center" />
        ) : null}
        {props.oidc ? (
          <>
            <SsoButton label={ssoLabel} disabled={view.submitting} onClick={props.onOidc} />
            <Text c="dimmed" size="xs" ta="center">
              {t('auth.login.redirectNotice')}
            </Text>
          </>
        ) : null}
        {props.local || props.oidc ? null : <UnavailableNotice />}
      </Stack>
    </AuthCard>
  )
}
