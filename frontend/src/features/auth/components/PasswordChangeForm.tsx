import { Alert, Button, Stack, Text, Title } from '@mantine/core'
import type { ReactElement, SyntheticEvent } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SectionBlock, SectionCard, SectionFooter } from '../../../shared/ui'
import { useChangeMyPassword, useLogout } from '../api/auth.queries'
import { savePassword, validationKey } from '../passwordChange'
import type { PasswordFieldName } from '../passwordChange'
import { AuthCard } from './AuthCard'
import { PasswordInputs } from './PasswordInputs'
import type { PasswordFormProps } from './PasswordInputs'
import { AUTH_CONTROL_STYLE } from './authControl'

function SignOutButton(props: PasswordFormProps): ReactElement | null {
  const { t } = useTranslation()
  const { onLogout } = props

  return onLogout === undefined ? null : (
    <Button
      type="button"
      variant="default"
      style={AUTH_CONTROL_STYLE}
      disabled={props.logoutPending}
      onClick={onLogout}
    >
      {t('auth.passwordChange.signOut')}
    </Button>
  )
}

function PasswordForm(props: PasswordFormProps): ReactElement {
  const { t } = useTranslation()
  const submit = (
    <Button type="submit" loading={props.busy} disabled={props.busy}>
      {t('auth.passwordChange.submit')}
    </Button>
  )

  return (
    <form onSubmit={props.onSubmit} aria-busy={props.busy}>
      {props.forced ? (
        <Stack gap="sm">
          <PasswordInputs {...props} />
          {submit}
          <SignOutButton {...props} />
        </Stack>
      ) : (
        <>
          <PasswordInputs {...props} />
          <SectionFooter>{submit}</SectionFooter>
        </>
      )}
    </form>
  )
}

interface PasswordPanelProps extends PasswordFormProps {
  readonly error: string | null
  readonly complete: boolean
}

function PasswordResult({ error, complete }: PasswordPanelProps): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      {error === null ? null : (
        <Alert color="red" role="alert">
          {t(error)}
        </Alert>
      )}
      {complete ? (
        <Alert color="green" role="status">
          {t('auth.passwordChange.success')}
        </Alert>
      ) : null}
    </>
  )
}

function PasswordPanel(props: PasswordPanelProps): ReactElement {
  const { t } = useTranslation()

  if (!props.forced) {
    return (
      <>
        {props.error === null && !props.complete ? null : (
          <SectionBlock>
            <PasswordResult {...props} />
          </SectionBlock>
        )}
        <PasswordForm {...props} />
      </>
    )
  }

  return (
    <Stack gap="md">
      <Title order={1} size="h2">
        {t('auth.passwordChange.forcedHeading')}
      </Title>
      <Text c="dimmed">{t('auth.passwordChange.forcedDescription')}</Text>
      <PasswordResult {...props} />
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
      values={form}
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
