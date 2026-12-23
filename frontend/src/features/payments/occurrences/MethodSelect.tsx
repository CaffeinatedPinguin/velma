import { Select } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentMethodResponse } from '../../../shared/api/generated/types'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import { usePaymentMethods } from '../methods/api/methods.queries'

interface MethodSelectProps {
  readonly label: string
  readonly noneLabel: string
  readonly value: string | null
  readonly error?: string | undefined
  readonly onChange: (methodId: string | null) => void
}

function optionLabel(method: PaymentMethodResponse): string {
  const digits = method.lastFour ?? ''
  return digits === '' ? method.name : `${method.name} ••${digits}`
}

/** The active methods only: a retired method is out of every choice. */
export function MethodSelect({
  label,
  noneLabel,
  value,
  error,
  onChange,
}: MethodSelectProps): ReactElement {
  const { t } = useTranslation()
  const methods = usePaymentMethods(false)
  const data = (methods.data ?? []).map((method) => ({
    value: method.id,
    label: optionLabel(method),
  }))
  const unavailable = methods.isPending || methods.isError
  return (
    <Select
      label={label}
      data={data}
      value={value}
      placeholder={methods.isPending ? t('payments.occurrences.settle.methodsLoading') : noneLabel}
      disabled={unavailable}
      error={methods.isError ? t('payments.occurrences.settle.methodsError') : error}
      clearable
      allowDeselect
      comboboxProps={{ withinPortal: true }}
      styles={{ input: { minHeight: TOUCH_TARGET_REM } }}
      onChange={onChange}
    />
  )
}
