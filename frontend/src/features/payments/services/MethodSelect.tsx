import { Select } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { ServiceMethodBody } from '../../../shared/api/generated/types'
import { usePaymentMethods } from '../methods/api/methods.queries'
import { FIELD_STYLES } from './fieldStyles'
import { methodChoices } from './methodChoices'

interface MethodSelectProps {
  readonly value: string
  /** The method the service has now; it stays selectable for this service even when retired. */
  readonly current: ServiceMethodBody | null
  readonly error?: string | undefined
  readonly onChange: (methodId: string) => void
}

export function MethodSelect({ value, current, error, onChange }: MethodSelectProps): ReactElement {
  const { t } = useTranslation()
  const methods = usePaymentMethods(false)
  return (
    <Select
      label={t('payments.services.field.method')}
      placeholder={t('payments.services.field.methodNone')}
      value={value === '' ? null : value}
      data={methodChoices(t, methods.data ?? [], current)}
      disabled={methods.isPending}
      error={error}
      styles={FIELD_STYLES}
      clearable
      onChange={(next) => {
        onChange(next ?? '')
      }}
    />
  )
}
