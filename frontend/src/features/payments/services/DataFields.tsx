import { Stack, Textarea, TextInput } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import {
  NEW_PAYMENT_SERVICE_REQUEST_DESCRIPTION_MAX_LENGTH,
  NEW_PAYMENT_SERVICE_REQUEST_TITLE_MAX_LENGTH,
} from '../../../shared/api/generated/limits'
import type { PaymentServiceResponse } from '../../../shared/api/generated/types'
import { ChoiceSegmentedControl } from '../../../shared/ui'
import { FIELD_STYLES } from './fieldStyles'
import { MethodSelect } from '../components/MethodSelect'
import { ScheduleSection } from './ScheduleSection'
import { ServiceType, SettleMode } from './model'
import type { ServiceFormModel } from './useServiceForm'
import { ServiceField } from './validation'
import styles from './services.module.css'

const TYPES = [ServiceType.BILL, ServiceType.SUBSCRIPTION] as const
const SETTLE_MODES = [SettleMode.MANUAL, SettleMode.AUTO] as const
const CURRENCY_LENGTH = 3

interface FieldsProps {
  readonly model: ServiceFormModel
  readonly service: PaymentServiceResponse | null
  readonly today: string
}

function AmountFields({ model }: Pick<FieldsProps, 'model'>): ReactElement {
  const { t } = useTranslation()
  const { draft } = model

  return (
    <div className={styles.fieldGrid}>
      <TextInput
        label={t('payments.services.field.amount')}
        description={t('payments.services.field.amountHint')}
        value={draft.amount}
        inputMode="decimal"
        autoComplete="off"
        error={model.message(ServiceField.AMOUNT)}
        styles={FIELD_STYLES}
        onChange={(event) => {
          model.change({ amount: event.currentTarget.value })
        }}
        onBlur={() => {
          model.touch(ServiceField.AMOUNT)
          model.touch(ServiceField.CURRENCY)
        }}
      />
      <TextInput
        label={t('payments.services.field.currency')}
        value={draft.currency}
        autoComplete="off"
        maxLength={CURRENCY_LENGTH}
        error={model.message(ServiceField.CURRENCY)}
        styles={FIELD_STYLES}
        onChange={(event) => {
          model.change({ currency: event.currentTarget.value.toUpperCase() })
        }}
        onBlur={() => {
          model.touch(ServiceField.CURRENCY)
        }}
      />
    </div>
  )
}

function KindFields({ model }: Pick<FieldsProps, 'model'>): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      <ChoiceSegmentedControl<ServiceType>
        label={t('payments.services.field.type')}
        value={model.draft.type}
        fullWidth
        options={TYPES.map((type) => ({ value: type, label: t(`payments.services.type.${type}`) }))}
        onChange={(type) => {
          model.change({ type })
        }}
      />
      <ChoiceSegmentedControl<SettleMode>
        label={t('payments.services.field.settle')}
        value={model.draft.settleMode}
        fullWidth
        options={SETTLE_MODES.map((mode) => ({
          value: mode,
          label: t(`payments.services.settle.${mode}`),
        }))}
        onChange={(settleMode) => {
          model.change({ settleMode })
        }}
      />
    </>
  )
}

function NameFields({ model }: Pick<FieldsProps, 'model'>): ReactElement {
  const { t } = useTranslation()
  const { draft } = model

  return (
    <>
      <TextInput
        label={t('payments.services.field.title')}
        value={draft.title}
        autoComplete="off"
        maxLength={NEW_PAYMENT_SERVICE_REQUEST_TITLE_MAX_LENGTH + 1}
        data-autofocus
        error={model.message(ServiceField.TITLE)}
        styles={FIELD_STYLES}
        onChange={(event) => {
          model.change({ title: event.currentTarget.value })
        }}
        onBlur={() => {
          model.touch(ServiceField.TITLE)
        }}
      />
      <Textarea
        label={t('payments.services.field.description')}
        value={draft.description}
        minRows={2}
        maxLength={NEW_PAYMENT_SERVICE_REQUEST_DESCRIPTION_MAX_LENGTH + 1}
        error={model.message(ServiceField.DESCRIPTION)}
        onChange={(event) => {
          model.change({ description: event.currentTarget.value })
        }}
        onBlur={() => {
          model.touch(ServiceField.DESCRIPTION)
        }}
      />
    </>
  )
}

/** The "Dane" tab: name, kind, amount, method and the rhythm. */
export function DataFields({ model, service, today }: FieldsProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="sm">
      <NameFields model={model} />
      <KindFields model={model} />
      <AmountFields model={model} />
      <MethodSelect
        label={t('payments.services.field.method')}
        value={model.draft.methodId === '' ? null : model.draft.methodId}
        current={service?.method ?? null}
        excludeSingleUse
        error={model.message(ServiceField.METHOD)}
        onChange={(methodId) => {
          model.change({ methodId: methodId ?? '' })
        }}
      />
      <ScheduleSection model={model} today={today} service={service} />
    </Stack>
  )
}
