import { PasswordInput, Text } from '@mantine/core'
import type { ReactElement, SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { SettingRow } from '../../../shared/ui'
import { PASSWORD_AUTOCOMPLETE, PASSWORD_FIELD_NAME } from '../passwordChange'
import type { PasswordFieldName } from '../passwordChange'

interface PasswordFieldProps {
  readonly label: string
  readonly name: string
  readonly autoComplete: (typeof PASSWORD_AUTOCOMPLETE)[keyof typeof PASSWORD_AUTOCOMPLETE]
  readonly value: string
  readonly disabled: boolean
  /** A settings row with the label on the left; the forced screen stacks them. */
  readonly inRow: boolean
  readonly hint?: string
  readonly onChange: (value: string) => void
}

function PasswordField(props: PasswordFieldProps): ReactElement {
  const content = (
    <>
      <PasswordInput
        {...(props.inRow ? { 'aria-label': props.label } : { label: props.label })}
        name={props.name}
        autoComplete={props.autoComplete}
        value={props.value}
        onChange={(event) => {
          props.onChange(event.currentTarget.value)
        }}
        disabled={props.disabled}
        required
      />
      {props.hint === undefined ? null : (
        <Text size="xs" c="dimmed">
          {props.hint}
        </Text>
      )}
    </>
  )

  return props.inRow ? <SettingRow label={props.label}>{content}</SettingRow> : content
}

export interface PasswordValues {
  readonly currentPassword: string
  readonly newPassword: string
  readonly confirmation: string
}

export interface PasswordFormProps {
  readonly forced: boolean
  readonly values: PasswordValues
  readonly busy: boolean
  readonly onFieldChange: (name: PasswordFieldName, value: string) => void
  readonly onSubmit: (event: SyntheticEvent<HTMLFormElement>) => void
  readonly onLogout: (() => void) | undefined
  readonly logoutPending: boolean
}

export function PasswordInputs(props: PasswordFormProps): ReactElement {
  const { t } = useTranslation()
  const shared = { disabled: props.busy, inRow: !props.forced }

  return (
    <>
      <PasswordField
        {...shared}
        label={t('auth.passwordChange.currentPassword')}
        name="currentPassword"
        autoComplete={PASSWORD_AUTOCOMPLETE.CURRENT}
        value={props.values.currentPassword}
        onChange={(value) => {
          props.onFieldChange(PASSWORD_FIELD_NAME.CURRENT, value)
        }}
      />
      <PasswordField
        {...shared}
        label={t('auth.passwordChange.newPassword')}
        name="newPassword"
        autoComplete={PASSWORD_AUTOCOMPLETE.NEW}
        value={props.values.newPassword}
        hint={t('auth.passwordChange.requirement')}
        onChange={(value) => {
          props.onFieldChange(PASSWORD_FIELD_NAME.NEW, value)
        }}
      />
      <PasswordField
        {...shared}
        label={t('auth.passwordChange.confirmPassword')}
        name="confirmPassword"
        autoComplete={PASSWORD_AUTOCOMPLETE.NEW}
        value={props.values.confirmation}
        onChange={(value) => {
          props.onFieldChange(PASSWORD_FIELD_NAME.CONFIRMATION, value)
        }}
      />
    </>
  )
}
