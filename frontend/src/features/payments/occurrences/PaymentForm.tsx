import { Stack, Text, TextInput } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import {
  NEW_ONE_OFF_PAYMENT_REQUEST_NOTE_MAX_LENGTH,
  NEW_ONE_OFF_PAYMENT_REQUEST_TITLE_MAX_LENGTH,
} from '../../../shared/api/generated/limits'
import { DiscardChangesDialog, TOUCH_TARGET_REM, useDirtyReport } from '../../../shared/ui'
import { TagPicker } from '../../tags'
import { FormArea, makeBinder, serverMessage } from './binder'
import { FormField } from './failures'
import { AmountField, CurrencyField, DateField, NoteField } from './Fields'
import { FormAlert } from './FormAlert'
import { FormFooter } from './FormFooter'
import { MethodSelect } from './MethodSelect'
import { PanelShell } from './PanelShell'
import { PaymentKindFields } from './PaymentKindFields'
import { PaymentKind } from './paymentFormModel'
import type { PaymentTextKey } from './paymentFormModel'
import type { PaymentOccurrence } from './state'
import { useDiscardGuard } from './useDiscardGuard'
import { usePaymentForm } from './usePaymentForm'
import type { PaymentFormModel } from './usePaymentForm'
import styles from './occurrences.module.css'

interface PaymentFormProps {
  /** Set: an additional payment of this service, the kind is fixed. Absent: the person picks one-off or a service. */
  readonly serviceId?: string | undefined
  /** The currency of the fixed service; a one-off payment starts with PLN. */
  readonly defaultCurrency?: string | null | undefined
  readonly onSaved: (occurrence: PaymentOccurrence) => void
  readonly onClose: () => void
  readonly onDirtyChange?: ((dirty: boolean) => void) | undefined
}

function TitleField({ model }: { readonly model: PaymentFormModel }): ReactElement {
  const { t } = useTranslation()
  const binding = makeBinder<PaymentTextKey>(
    t,
    FormArea.PAYMENT,
    model,
  )({
    key: 'title',
    field: FormField.TITLE,
    rule: model.errors.title,
  })
  return (
    <TextInput
      label={t('payments.occurrences.form.titleField')}
      value={binding.value}
      maxLength={NEW_ONE_OFF_PAYMENT_REQUEST_TITLE_MAX_LENGTH}
      autoComplete="off"
      error={binding.error}
      styles={{ input: { minHeight: TOUCH_TARGET_REM } }}
      onChange={(event) => {
        binding.onChange(event.currentTarget.value)
      }}
      onBlur={binding.onBlur}
    />
  )
}

function Tags({
  model,
  additional,
}: {
  readonly model: PaymentFormModel
  readonly additional: boolean
}): ReactElement {
  const { t } = useTranslation()
  if (additional) {
    return (
      <Text size="sm" c="dimmed">
        {t('payments.occurrences.form.inheritedTags')}
      </Text>
    )
  }
  return (
    <TagPicker
      label={t('payments.occurrences.form.tags')}
      value={model.draft.tagIds}
      onChange={(tagIds) => {
        model.change({ tagIds })
      }}
    />
  )
}

function useBinding(model: PaymentFormModel): ReturnType<typeof makeBinder<PaymentTextKey>> {
  const { t } = useTranslation()
  return makeBinder<PaymentTextKey>(t, FormArea.PAYMENT, model)
}

function useLabel(): (key: string) => string {
  const { t } = useTranslation()
  return (key) => t(`payments.occurrences.form.${key}`)
}

function MoneyRow(props: {
  readonly model: PaymentFormModel
  readonly additional: boolean
}): ReactElement {
  const { model } = props
  const bind = useBinding(model)
  const label = useLabel()
  return (
    <div className={styles.fieldGrid}>
      <AmountField
        label={label('amount')}
        description={label('amountHint')}
        binding={bind({ key: 'amount', field: FormField.AMOUNT, rule: model.errors.amount })}
      />
      <CurrencyField
        label={label('currency')}
        description={props.additional ? label('currencyHint') : undefined}
        binding={bind({ key: 'currency', field: FormField.CURRENCY, rule: model.errors.currency })}
      />
    </div>
  )
}

function DueMethodRow({ model }: { readonly model: PaymentFormModel }): ReactElement {
  const { t } = useTranslation()
  const bind = useBinding(model)
  const label = useLabel()
  return (
    <div className={styles.fieldGrid}>
      <DateField
        label={label('dueDate')}
        description={label('dueHint')}
        binding={bind({ key: 'dueDate', field: FormField.DUE_DATE })}
      />
      <MethodSelect
        label={label('method')}
        noneLabel={label('methodNone')}
        value={model.draft.methodId}
        error={serverMessage(t, FormArea.PAYMENT, model.serverErrors.method)}
        onChange={(methodId) => {
          model.change({ methodId })
        }}
      />
    </div>
  )
}

function PaymentFields(props: {
  readonly model: PaymentFormModel
  readonly fixedService: boolean
}): ReactElement {
  const { model } = props
  const bind = useBinding(model)
  const label = useLabel()
  return (
    <Stack gap="sm">
      {props.fixedService ? null : <PaymentKindFields model={model} />}
      <TitleField model={model} />
      <MoneyRow model={model} additional={model.draft.kind === PaymentKind.SERVICE} />
      <DueMethodRow model={model} />
      <NoteField
        label={label('note')}
        maxLength={NEW_ONE_OFF_PAYMENT_REQUEST_NOTE_MAX_LENGTH}
        binding={bind({ key: 'note', field: FormField.NOTE, rule: model.errors.note })}
      />
      <Tags model={model} additional={model.draft.kind === PaymentKind.SERVICE} />
    </Stack>
  )
}

/**
 * The form of a payment outside the schedule: a one-off one (own tags) or, with
 * a service id, an additional one of that service (tags inherited). It is a panel
 * body: the host puts it in the inspector, a sheet or a screen.
 */
export function PaymentForm(props: PaymentFormProps): ReactElement {
  const { t } = useTranslation()
  const model = usePaymentForm(props)
  const guard = useDiscardGuard(model.dirty, props.onClose)
  useDirtyReport(model.dirty, props.onDirtyChange)
  const saving = model.pending ? 'saving' : 'save'
  return (
    <>
      <PanelShell
        title={t('payments.occurrences.form.title')}
        onClose={guard.requestClose}
        onSubmit={model.submit}
        notice={
          model.failure === null ? null : (
            <FormAlert message={t('payments.occurrences.form.failed')} />
          )
        }
        footer={
          <FormFooter
            saveLabel={t(`payments.occurrences.form.${saving}`)}
            pending={model.pending}
            disabled={false}
            onCancel={guard.requestClose}
          />
        }
      >
        <PaymentFields model={model} fixedService={props.serviceId !== undefined} />
      </PanelShell>
      {guard.asking ? (
        <DiscardChangesDialog onCancel={guard.keepEditing} onDiscard={props.onClose} />
      ) : null}
    </>
  )
}
