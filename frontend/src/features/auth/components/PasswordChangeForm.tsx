import { Alert, Button, PasswordInput, Stack, Text, Title } from '@mantine/core'
import type { ReactElement, SyntheticEvent } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SectionCard } from '../../../shared/ui'
import { useChangeMyPassword, useLogout } from '../api/auth.queries'
import {
  PASSWORD_AUTOCOMPLETE,
  PASSWORD_FIELD_NAME,
  savePassword,
  validationKey,
} from '../passwordChange'
import type { PasswordFieldName } from '../passwordChange'
import { AuthCard } from './AuthCard'
import { AUTH_CONTROL_STYLE } from './authControl'

interface PasswordFieldProps {
  readonly label: string
  readonly name: string
  readonly autoComplete: (typeof PASSWORD_AUTOCOMPLETE)[keyof typeof PASSWORD_AUTOCOMPLETE]
  readonly value: string
  readonly disabled: boolean
  readonly onChange: (value: string) => void
}

function PasswordField(props: PasswordFieldProps): ReactElement {
  return (
    <PasswordInput
      label={props.label}
      name={props.name}
      autoComplete={props.autoComplete}
      value={props.value}
      onChange={(event) => {
        props.onChange(event.currentTarget.value)
      }}
      disabled={props.disabled}
      required
    />
  )
}

interface PasswordFormProps {
  readonly currentPassword: string
  readonly newPassword: string
  readonly confirmation: string
  readonly busy: boolean
  readonly onFieldChange: (name: PasswordFieldName, value: string) => void
  readonly onSubmit: (event: SyntheticEvent<HTMLFormElement>) => void
  readonly onLogout: (() => void) | undefined
  readonly logoutPending: boolean
}

function PasswordInputs(props: PasswordFormProps): ReactElement {
  const { t } = useTranslation()
  return (
    <>
      <PasswordField
        label={t('auth.passwordChange.currentPassword')}
        name="currentPassword"
        autoComplete={PASSWORD_AUTOCOMPLETE.CURRENT}
        value={props.currentPassword}
        disabled={props.busy}
        onChange={(value) => {
          props.onFieldChange(PASSWORD_FIELD_NAME.CURRENT, value)
        }}
      />
      <PasswordField
        label={t('auth.passwordChange.newPassword')}
        name="newPassword"
        autoComplete={PASSWORD_AUTOCOMPLETE.NEW}
        value={props.newPassword}
        disabled={props.busy}
        onChange={(value) => {
          props.onFieldChange(PASSWORD_FIELD_NAME.NEW, value)
        }}
      />
      <PasswordField
        label={t('auth.passwordChange.confirmPassword')}
        name="confirmPassword"
        autoComplete={PASSWORD_AUTOCOMPLETE.NEW}
        value={props.confirmation}
        disabled={props.busy}
        onChange={(value) => {
          props.onFieldChange(PASSWORD_FIELD_NAME.CONFIRMATION, value)
        }}
      />
      <Text size="sm" c="dimmed">
        {t('auth.passwordChange.requirement')}
      </Text>
    </>
  )
}

function PasswordForm(props: PasswordFormProps): ReactElement {
  const { t } = useTranslation()
  return (
    <form onSubmit={props.onSubmit} aria-busy={props.busy}>
      <Stack gap="sm">
        <PasswordInputs {...props} />
        <Button type="submit" loading={props.busy} disabled={props.busy}>
          {t('auth.passwordChange.submit')}
        </Button>
        {props.onLogout === undefined ? null : (
          <Button
            type="button"
            variant="default"
            style={AUTH_CONTROL_STYLE}
            disabled={props.logoutPending}
            onClick={() => {
              props.onLogout?.()
            }}
          >
            {t('auth.passwordChange.signOut')}
          </Button>
        )}
      </Stack>
    </form>
  )
}

interface PasswordPanelProps extends PasswordFormProps {
  readonly forced: boolean
  readonly error: string | null
  readonly complete: boolean
}

function PasswordPanel(props: PasswordPanelProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Stack gap="md">
      {props.forced ? (
        <Title order={1} size="h2">
          {t('auth.passwordChange.forcedHeading')}
        </Title>
      ) : null}
      {props.forced ? <Text c="dimmed">{t('auth.passwordChange.forcedDescription')}</Text> : null}
      {props.error === null ? null : (
        <Alert color="red" role="alert">
          {t(props.error)}
        </Alert>
      )}
      {props.complete ? (
        <Alert color="green" role="status">
          {t('auth.passwordChange.success')}
        </Alert>
      ) : null}
      <PasswordForm {...props} />
    </Stack>
  )
}

interface FormState {
  currentPassword: string
  newPassword: string
  confirmation: string
}

function usePasswordFields(): {
  readonly form: FormState
  readonly error: string | null
  readonly complete: boolean
  readonly updateField: (name: PasswordFieldName, value: string) => void
  readonly setError: (key: string | null) => void
  readonly setComplete: (complete: boolean) => void
  readonly clear: () => void
} {
  const [form, setForm] = useState<FormState>({
    currentPassword: '',
    newPassword: '',
    confirmation: '',
  })
  const [error, setError] = useState<string | null>(null)
  const [complete, setComplete] = useState(false)
  function updateField(name: PasswordFieldName, value: string): void {
    setForm((current) => ({ ...current, [name]: value }))
    setError(null)
    setComplete(false)
  }
  function clear(): void {
    setForm({ currentPassword: '', newPassword: '', confirmation: '' })
  }
  return { form, error, complete, updateField, setError, setComplete, clear }
}

function useSubmitPasswordChange(
  form: FormState,
  change: ReturnType<typeof useChangeMyPassword>,
  fields: ReturnType<typeof usePasswordFields>,
  onComplete?: () => void,
): (event: SyntheticEvent<HTMLFormElement>) => void {
  function submit(event: SyntheticEvent<HTMLFormElement>): void {
    event.preventDefault()
    const invalid = validationKey(form.currentPassword, form.newPassword, form.confirmation)
    if (invalid !== null) {
      fields.setError(`auth.passwordChange.${invalid}`)
      return
    }
    fields.setError(null)
    void savePassword(
      { currentPassword: form.currentPassword, newPassword: form.newPassword },
      {
        mutate: change.mutateAsync,
        reset: change.reset,
        complete: () => {
          fields.setComplete(true)
          fields.clear()
          onComplete?.()
        },
        fail: fields.setError,
      },
    )
  }
  return submit
}

function PasswordChangeContent({
  forced,
  onComplete,
}: {
  readonly forced: boolean
  readonly onComplete?: () => void
}): ReactElement {
  const { t } = useTranslation()
  const change = useChangeMyPassword()
  const logout = useLogout()
  const fields = usePasswordFields()
  const submit = useSubmitPasswordChange(fields.form, change, fields, onComplete)
  const { form, error, complete, updateField } = fields
  const onLogout = forced
    ? () => {
        logout.mutate()
      }
    : undefined
  const panel = (
    <PasswordPanel
      forced={forced}
      currentPassword={form.currentPassword}
      newPassword={form.newPassword}
      confirmation={form.confirmation}
      busy={change.isPending}
      onFieldChange={updateField}
      onSubmit={submit}
      onLogout={onLogout}
      logoutPending={logout.isPending}
      error={error}
      complete={complete}
    />
  )
  return forced ? (
    <AuthCard>{panel}</AuthCard>
  ) : (
    <SectionCard heading={t('auth.passwordChange.heading')}>{panel}</SectionCard>
  )
}

export function ForcedPasswordChangeScreen({
  onComplete,
}: {
  readonly onComplete: () => void
}): ReactElement {
  return <PasswordChangeContent forced onComplete={onComplete} />
}

export function PasswordChangeSettings(): ReactElement {
  return <PasswordChangeContent forced={false} />
}
