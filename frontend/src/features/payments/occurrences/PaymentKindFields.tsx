import { Select, Stack } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { ChoiceSegmentedControl, TOUCH_TARGET_REM } from '../../../shared/ui'
import { usePaymentServices } from '../services/api/services.queries'
import { ServiceListState } from '../services/api/services.api'
import { FormArea, serverMessage } from './binder'
import { FormField } from './failures'
import { PaymentKind } from './paymentFormModel'
import type { PaymentFormModel } from './usePaymentForm'

function ServicePicker({ model }: { readonly model: PaymentFormModel }): ReactElement {
  const { t } = useTranslation()
  const services = usePaymentServices(ServiceListState.ACTIVE)
  const items = services.data ?? []
  const shown = model.errors.service !== null && model.shown.isShown(FormField.SERVICE)
  const rule = shown ? t('payments.occurrences.form.error.service') : undefined

  return (
    <Select
      label={t('payments.occurrences.form.service')}
      placeholder={
        services.isPending
          ? t('payments.occurrences.form.servicesLoading')
          : t('payments.occurrences.form.servicePlaceholder')
      }
      nothingFoundMessage={t('payments.occurrences.form.servicesEmpty')}
      data={items.map((item) => ({ value: item.id, label: item.title }))}
      value={model.draft.serviceId === '' ? null : model.draft.serviceId}
      disabled={services.isPending || services.isError}
      error={
        services.isError
          ? t('payments.occurrences.form.servicesError')
          : (rule ?? serverMessage(t, FormArea.PAYMENT, model.serverErrors.service))
      }
      searchable
      styles={{ input: { minHeight: TOUCH_TARGET_REM } }}
      onChange={(id) => {
        const item = items.find((candidate) => candidate.id === id)

        model.setService(id ?? '', item?.currency)
      }}
      onBlur={() => {
        model.shown.touch(FormField.SERVICE)
      }}
    />
  )
}

/**
 * The kind of the payment, "Jednorazowa" or "Do usługi", and the active service
 * of the second one. A caller that fixes the service shows neither.
 */
export function PaymentKindFields({ model }: { readonly model: PaymentFormModel }): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="sm">
      <ChoiceSegmentedControl<PaymentKind>
        label={t('payments.occurrences.form.kind')}
        value={model.draft.kind}
        fullWidth
        options={[
          { value: PaymentKind.ONE_OFF, label: t('payments.occurrences.form.kindOneOff') },
          { value: PaymentKind.SERVICE, label: t('payments.occurrences.form.kindService') },
        ]}
        onChange={model.setKind}
      />
      {model.draft.kind === PaymentKind.SERVICE ? <ServicePicker model={model} /> : null}
    </Stack>
  )
}
