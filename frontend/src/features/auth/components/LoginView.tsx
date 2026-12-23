import { Alert, Button, Divider, PasswordInput, Stack, Text, TextInput, Title } from '@mantine/core'
import type { ReactElement, SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { IconLock, IconShield, IconUser } from '@tabler/icons-react'
import { LoginStatus } from '../model'
import type { LoginViewProps } from '../model'
import { AuthCard } from './AuthCard'
import { useLoginView } from '../useLoginView'
import { AUTH_CONTROL_STYLE } from './authControl'
import { FieldIcon } from './FieldIcon'
import { LoginAlerts } from './LoginAlerts'
import styles from './auth.module.css'

const ICON_SIZE = '1rem'
const USER_ICON = <IconUser size={ICON_SIZE} />
const LOCK_ICON = <IconLock size={ICON_SIZE} />

function LoginHeader({ status }: { readonly status: LoginStatus }): ReactElement {
  const { t } = useTranslation()
  const expired = status === LoginStatus.SESSION_EXPIRED
  const quiet = expired || status === LoginStatus.RATE_LIMITED

  return (
    <div>
      <Title order={1} size="h2" mt="xs">
        {expired ? t('auth.login.sessionExpired.heading') : t('auth.login.heading')}
      </Title>
      {quiet ? null : (
        <Text c="dimmed" size="sm">
          {t('auth.login.subtitle')}
        </Text>
      )}
    </div>
  )
}

interface CredentialsProps {
  readonly username: string
  readonly password: string
  readonly disabled: boolean
  readonly invalid: boolean
  readonly onUsernameChange: (value: string) => void
  readonly onPasswordChange: (value: string) => void
}

function PasswordField(props: CredentialsProps): ReactElement {
  const { t } = useTranslation()
  const { password, disabled, invalid, onPasswordChange } = props

  return (
    <PasswordInput
      label={t('auth.login.password')}
      leftSectionPointerEvents="all"
      leftSection={<FieldIcon label={t('auth.login.password')}>{LOCK_ICON}</FieldIcon>}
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
        style: { ...AUTH_CONTROL_STYLE, minWidth: AUTH_CONTROL_STYLE.minHeight },
      }}
    />
  )
}

function CredentialsFields(props: CredentialsProps): ReactElement {
  const { t } = useTranslation()
  const { username, disabled, invalid, onUsernameChange } = props

  return (
    <>
      <TextInput
        label={t('auth.login.username')}
        leftSectionPointerEvents="all"
        leftSection={<FieldIcon label={t('auth.login.username')}>{USER_ICON}</FieldIcon>}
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
      <PasswordField {...props} />
    </>
  )
}

interface LocalLoginFormProps extends CredentialsProps {
  readonly submitting: boolean
  readonly locked: boolean
  readonly onSubmit: (event: SyntheticEvent<HTMLFormElement>) => void
}

function LocalLoginForm(props: LocalLoginFormProps): ReactElement {
  const { t } = useTranslation()
  const { submitting, locked, onSubmit } = props

  return (
    <form onSubmit={onSubmit} aria-busy={submitting}>
      <Stack gap="sm">
        <CredentialsFields {...props} disabled={submitting} />
        <Button
          type="submit"
          fullWidth
          loading={submitting}
          disabled={submitting || locked}
          style={AUTH_CONTROL_STYLE}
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
      className={styles.sso}
      leftSection={
        <FieldIcon label={label}>
          <IconShield size={ICON_SIZE} />
        </FieldIcon>
      }
      fullWidth
      onClick={onClick}
      disabled={disabled}
      style={AUTH_CONTROL_STYLE}
    >
      {label}
    </Button>
  )
}

function SsoSection({
  status,
  disabled,
  onClick,
}: {
  readonly status: LoginStatus
  readonly disabled: boolean
  readonly onClick: () => void
}): ReactElement {
  const { t } = useTranslation()
  const label = status === LoginStatus.OIDC_ERROR ? t('auth.login.ssoRetry') : t('auth.login.sso')

  return (
    <>
      <SsoButton label={label} disabled={disabled} onClick={onClick} />
      <Text c="dimmed" size="xs" ta="center">
        {t('auth.login.redirectNotice')}
      </Text>
    </>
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

function LoginIntro(props: LoginViewProps): ReactElement {
  const status = props.status ?? LoginStatus.IDLE

  return (
    <>
      <LoginHeader status={status} />
      <LoginAlerts
        status={status}
        redirectTo={props.redirectTo}
        retrySeconds={props.retrySeconds ?? 0}
      />
    </>
  )
}

export function LoginView(props: LoginViewProps): ReactElement {
  const { t } = useTranslation()
  const view = useLoginView(props)
  const status = props.status ?? LoginStatus.IDLE
  const locked = status === LoginStatus.RATE_LIMITED
  const disabled = view.submitting || locked

  return (
    <AuthCard>
      <Stack gap="md">
        <LoginIntro {...props} />
        {props.local ? (
          <LocalLoginForm
            username={view.username}
            password={view.password}
            invalid={view.invalid}
            disabled={view.submitting}
            submitting={view.submitting}
            locked={locked}
            onUsernameChange={view.handleUsernameChange}
            onPasswordChange={view.handlePasswordChange}
            onSubmit={view.handleSubmit}
          />
        ) : null}
        {props.local && props.oidc ? (
          <Divider label={t('auth.login.divider')} labelPosition="center" />
        ) : null}
        {props.oidc ? (
          <SsoSection status={status} disabled={disabled} onClick={props.onOidc} />
        ) : null}
        {props.local || props.oidc ? null : <UnavailableNotice />}
      </Stack>
    </AuthCard>
  )
}
