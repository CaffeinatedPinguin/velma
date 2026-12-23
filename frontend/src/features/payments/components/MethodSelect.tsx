import { Select } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { ServiceMethodBody } from '../../../shared/api/generated/types'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import { usePaymentMethods } from '../methods/api/methods.queries'
import { methodChoices } from './methodChoices'

interface MethodSelectProps {
  readonly label: string
  /** Null: no method. */
  readonly value: string | null
  /** The method the record has now; it stays selectable even when retired. */
  readonly current?: ServiceMethodBody | null | undefined
  /** True for a service: a single-use card cannot be its default method. */
  readonly excludeSingleUse?: boolean | undefined
  readonly error?: string | undefined
  readonly onChange: (methodId: string | null) => void
}

/** The one choice of a payment method: active methods only, loading and failed states included. */
export function MethodSelect({
  label,
  value,
  current,
  excludeSingleUse,
  error,
  onChange,
}: MethodSelectProps): ReactElement {
  const { t } = useTranslation()
  const methods = usePaymentMethods(false)
  const data = methodChoices(t, methods.data ?? [], {
    excludeSingleUse: excludeSingleUse === true,
    current: current ?? null,
  })

  return (
    <Select
      label={label}
      data={data}
      value={value}
      placeholder={t(
        methods.isPending ? 'payments.shared.methodsLoading' : 'payments.shared.methodNone',
      )}
      disabled={methods.isPending || methods.isError}
      error={methods.isError ? t('payments.shared.methodsError') : error}
      clearable
      styles={{ input: { minHeight: TOUCH_TARGET_REM } }}
      onChange={onChange}
    />
  )
}
