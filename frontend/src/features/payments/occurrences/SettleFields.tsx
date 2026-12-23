import { Stack, Textarea, TextInput } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { SETTLE_PAYMENT_REQUEST_NOTE_MAX_LENGTH } from '../../../shared/api/generated/limits'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import { fieldMessage } from './fieldMessage'
import { FormField } from './failures'
import { currencyInput } from './formRules'
import { MethodSelect } from './MethodSelect'
import type { SettleFormModel } from './useSettleForm'
import styles from './occurrences.module.css'

const FIELD_STYLES = { input: { minHeight: TOUCH_TARGET_REM } }

interface SettleFieldsProps {
  readonly model: SettleFormModel
}

/**
 * The fields of settling a payment: amount, currency, method, payment day and
 * note. They hold no dialog and no buttons, so the settle session shows the same
 * fields as a step. The day appears with the person's "today".
 */
export function SettleFields({ model }: SettleFieldsProps): ReactElement {
  const { t } = useTranslation()
  const { draft, errors, shown, serverErrors } = model
  const message = (field: FormField, rule: string | null): string | undefined =>
    fieldMessage(t, 'settle', field, rule, shown, serverErrors[field])
  return (
    <Stack gap="sm">
      <div className={styles.fieldGrid}>
        <TextInput
          label={t('payments.occurrences.settle.amount')}
          description={t('payments.occurrences.settle.amountHint')}
          value={draft.amount}
          inputMode="decimal"
          autoComplete="off"
          error={message(FormField.AMOUNT, errors.amount)}
          styles={FIELD_STYLES}
          onChange={(event) => {
            model.change({ amount: event.currentTarget.value })
          }}
          onBlur={() => {
            shown.touch(FormField.AMOUNT)
          }}
        />
        <TextInput
          label={t('payments.occurrences.settle.currency')}
          value={draft.currency}
          autoComplete="off"
          maxLength={3}
          error={message(FormField.CURRENCY, errors.currency)}
          styles={FIELD_STYLES}
          onChange={(event) => {
            model.change({ currency: currencyInput(event.currentTarget.value) })
          }}
          onBlur={() => {
            shown.touch(FormField.CURRENCY)
          }}
        />
      </div>
      <div className={styles.fieldGrid}>
        <MethodSelect
          label={t('payments.occurrences.settle.method')}
          noneLabel={t('payments.occurrences.settle.methodNone')}
          value={draft.methodId}
          error={message(FormField.METHOD, null)}
          onChange={(methodId) => {
            model.change({ methodId })
          }}
        />
        <TextInput
          type="date"
          label={t('payments.occurrences.settle.paidOn')}
          value={draft.paidOn ?? model.today}
          max={model.today}
          error={message(FormField.PAID_ON, errors.paidOn)}
          styles={FIELD_STYLES}
          onChange={(event) => {
            model.change({ paidOn: event.currentTarget.value })
          }}
          onBlur={() => {
            shown.touch(FormField.PAID_ON)
          }}
        />
      </div>
      <Textarea
        label={t('payments.occurrences.settle.note')}
        value={draft.note}
        autosize
        minRows={1}
        maxRows={4}
        maxLength={SETTLE_PAYMENT_REQUEST_NOTE_MAX_LENGTH}
        error={message(FormField.NOTE, errors.note)}
        onChange={(event) => {
          model.change({ note: event.currentTarget.value })
        }}
      />
    </Stack>
  )
}
