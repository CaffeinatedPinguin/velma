import { Alert, Button, Stack, Textarea, TextInput } from '@mantine/core'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CORRECT_PAYMENT_REQUEST_NOTE_MAX_LENGTH } from '../../../shared/api/generated/limits'
import { DiscardChangesDialog, TOUCH_TARGET_REM, useDirtyReport } from '../../../shared/ui'
import { FailureKind, FormField } from './failures'
import { fieldMessage } from './fieldMessage'
import { currencyInput } from './formRules'
import { PanelShell } from './PanelShell'
import { PaymentStatus } from '../../../shared/api/generated/enums'
import type { PaymentOccurrence } from './state'
import { useCorrectionForm } from './useCorrectionForm'
import styles from './occurrences.module.css'

const FIELD_STYLES = { input: { minHeight: TOUCH_TARGET_REM } }

interface CorrectionFormProps {
  readonly occurrence: PaymentOccurrence
  readonly onSaved: (occurrence: PaymentOccurrence) => void
  readonly onClose: () => void
  readonly onDirtyChange?: ((dirty: boolean) => void) | undefined
}

function dueHintKey(status: PaymentStatus): string {
  switch (status) {
    case PaymentStatus.EXPECTED:
      return 'dueHintExpected'
    case PaymentStatus.AWAITING_INVOICE:
      return 'dueHintAwaiting'
    case PaymentStatus.PAID_MANUAL:
    case PaymentStatus.AUTO_SETTLED:
    case PaymentStatus.SKIPPED:
      return 'dueHintClosed'
  }
}

/**
 * Correcting a payment: amount, currency, due date and note. Clearing the due
 * date is allowed and explained (the payment then waits for an invoice). A changed
 * draft asks once before it is dropped.
 */
export function CorrectionForm(props: CorrectionFormProps): ReactElement {
  const { t } = useTranslation()
  const model = useCorrectionForm(props.occurrence, props.onSaved)
  const [discarding, setDiscarding] = useState(false)
  useDirtyReport(model.dirty, props.onDirtyChange)
  const { draft, errors, shown, serverErrors } = model
  const message = (field: FormField, rule: string | null): string | undefined =>
    fieldMessage(t, 'correct', field, rule, shown, serverErrors[field])
  const requestClose = (): void => {
    if (model.dirty) {
      setDiscarding(true)
      return
    }
    props.onClose()
  }
  const failureKey = model.failure?.kind === FailureKind.MISSING ? 'missing' : 'failed'
  return (
    <>
      <PanelShell
        label={t('payments.occurrences.correct.title')}
        title={t('payments.occurrences.correct.title')}
        closeLabel={t('payments.occurrences.actions.close')}
        onClose={requestClose}
        onSubmit={model.submit}
        notice={
          model.failure === null ? null : (
            <div className={styles.notice}>
              <Alert color="red" role="alert">
                {t(`payments.occurrences.correct.${failureKey}`)}
              </Alert>
            </div>
          )
        }
        footer={
          <div className={styles.footerActions}>
            <Button variant="default" onClick={requestClose}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={model.pending} disabled={!model.dirty || model.pending}>
              {t(
                model.pending
                  ? 'payments.occurrences.correct.saving'
                  : 'payments.occurrences.correct.save',
              )}
            </Button>
          </div>
        }
      >
        <Stack gap="sm">
          <div className={styles.fieldGrid}>
            <TextInput
              label={t('payments.occurrences.correct.amount')}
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
              label={t('payments.occurrences.correct.currency')}
              value={draft.currency}
              maxLength={3}
              autoComplete="off"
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
          <TextInput
            type="date"
            label={t('payments.occurrences.correct.dueDate')}
            description={t(`payments.occurrences.correct.${dueHintKey(props.occurrence.status)}`)}
            value={draft.dueDate}
            error={message(FormField.DUE_DATE, null)}
            styles={FIELD_STYLES}
            onChange={(event) => {
              model.change({ dueDate: event.currentTarget.value })
            }}
          />
          <Textarea
            label={t('payments.occurrences.correct.note')}
            value={draft.note}
            autosize
            minRows={1}
            maxRows={4}
            maxLength={CORRECT_PAYMENT_REQUEST_NOTE_MAX_LENGTH}
            error={message(FormField.NOTE, errors.note)}
            onChange={(event) => {
              model.change({ note: event.currentTarget.value })
            }}
          />
        </Stack>
      </PanelShell>
      {discarding ? (
        <DiscardChangesDialog
          onCancel={() => {
            setDiscarding(false)
          }}
          onDiscard={props.onClose}
        />
      ) : null}
    </>
  )
}
