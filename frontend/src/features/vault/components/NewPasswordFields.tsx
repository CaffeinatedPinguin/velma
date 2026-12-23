import { PasswordInput } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { privateSessionConfig } from '../../../shared/config'
import type { NewPassword } from './useNewPassword'

export function NewPasswordFields({ model }: { readonly model: NewPassword }): ReactElement {
  const { t } = useTranslation()
  const min = privateSessionConfig.minPasswordLength

  return (
    <>
      <PasswordInput
        label={t('vault.newPassword')}
        description={t('vault.passwordRule', { min })}
        value={model.value}
        error={model.tooShort ? t('vault.passwordRule', { min }) : undefined}
        autoComplete="new-password"
        onChange={(event) => {
          model.setValue(event.currentTarget.value)
        }}
      />
      <PasswordInput
        label={t('vault.repeatPassword')}
        value={model.repeated}
        error={model.mismatch ? t('vault.passwordMismatch') : undefined}
        autoComplete="new-password"
        onChange={(event) => {
          model.setRepeated(event.currentTarget.value)
        }}
      />
    </>
  )
}
