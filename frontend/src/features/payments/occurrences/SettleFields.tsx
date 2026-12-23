import { Stack } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { SETTLE_PAYMENT_REQUEST_NOTE_MAX_LENGTH } from '../../../shared/api/generated/limits'
import { FormArea, makeBinder, serverMessage } from './binder'
import { FormField } from './failures'
import { AmountField, CurrencyField, DateField, NoteField } from './Fields'
import { MethodSelect } from '../components/MethodSelect'
import type { ShownFields } from '../../../shared/ui'
import type { SettleTextKey } from './settleModel'
import type { SettleFormModel } from './useSettleForm'
import styles from './occurrences.module.css'

const ALL_SHOWN: ShownFields = {
  isShown: () => true,
  touch: () => undefined,
  showAll: () => undefined,
}

function useBind(
  model: SettleFormModel,
  eager: boolean | undefined,
): ReturnType<typeof makeBinder<SettleTextKey>> {
  const { t } = useTranslation()
  const draft = { ...model.draft, paidOn: model.draft.paidOn ?? model.today }
  const shown = eager === true ? ALL_SHOWN : model.shown

  return makeBinder<SettleTextKey>(t, FormArea.SETTLE, { ...model, draft, shown })
}

function useLabel(): (key: string) => string {
  const { t } = useTranslation()

  return (key) => t(`payments.occurrences.settle.${key}`)
}

function AmountRow({ model, eager }: SettleFieldsProps): ReactElement {
  const bind = useBind(model, eager)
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
        binding={bind({ key: 'currency', field: FormField.CURRENCY, rule: model.errors.currency })}
      />
    </div>
  )
}

function MethodDayRow({ model, eager }: SettleFieldsProps): ReactElement {
  const { t } = useTranslation()
  const bind = useBind(model, eager)
  const label = useLabel()

  return (
    <div className={styles.fieldGrid}>
      <MethodSelect
        label={label('method')}
        value={model.draft.methodId}
        error={serverMessage(t, FormArea.SETTLE, model.serverErrors.method)}
        onChange={(methodId) => {
          model.change({ methodId })
        }}
      />
      <DateField
        label={label('paidOn')}
        max={model.today}
        binding={bind({ key: 'paidOn', field: FormField.PAID_ON, rule: model.errors.paidOn })}
      />
    </div>
  )
}

function NoteRow({ model, eager }: SettleFieldsProps): ReactElement {
  const bind = useBind(model, eager)
  const label = useLabel()

  return (
    <NoteField
      label={label('note')}
      maxLength={SETTLE_PAYMENT_REQUEST_NOTE_MAX_LENGTH}
      binding={bind({ key: 'note', field: FormField.NOTE, rule: model.errors.note })}
    />
  )
}

interface SettleFieldsProps {
  readonly model: SettleFormModel
  /** Show every rule at once, without waiting for a field to be left (the settle session does). */
  readonly eager?: boolean | undefined
}

/**
 * The fields of settling a payment: amount, currency, method, payment day and
 * note. They hold no dialog and no buttons, so the settle session shows the same
 * fields as a step. The day appears with the person's "today".
 */
export function SettleFields({ model, eager }: SettleFieldsProps): ReactElement {
  return (
    <Stack gap="sm">
      <AmountRow model={model} eager={eager} />
      <MethodDayRow model={model} eager={eager} />
      <NoteRow model={model} eager={eager} />
    </Stack>
  )
}
