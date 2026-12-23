import { Alert, Button, Stack, Text, Textarea, TextInput } from '@mantine/core'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  NEW_ONE_OFF_PAYMENT_REQUEST_NOTE_MAX_LENGTH,
  NEW_ONE_OFF_PAYMENT_REQUEST_TITLE_MAX_LENGTH,
} from '../../../shared/api/generated/limits'
import { DiscardChangesDialog, TOUCH_TARGET_REM, useDirtyReport } from '../../../shared/ui'
import { TagPicker } from '../../tags'
import { FormField } from './failures'
import { fieldMessage } from './fieldMessage'
import { currencyInput } from './formRules'
import { MethodSelect } from './MethodSelect'
import { PanelShell } from './PanelShell'
import type { PaymentOccurrence } from './state'
import { usePaymentForm } from './usePaymentForm'
import styles from './occurrences.module.css'

const FIELD_STYLES = { input: { minHeight: TOUCH_TARGET_REM } }

interface PaymentFormProps {
  /** Set: an additional payment of this service. Absent: a one-off payment. */
  readonly serviceId?: string | undefined
  /** The currency of the service, for an additional payment; a one-off payment starts with PLN. */
  readonly defaultCurrency?: string | null | undefined
  readonly onSaved: (occurrence: PaymentOccurrence) => void
  readonly onClose: () => void
  readonly onDirtyChange?: ((dirty: boolean) => void) | undefined
}

/**
 * The form of a payment outside the schedule: a one-off one (own tags) or, with
 * a service id, an additional one of that service (tags inherited). It is a panel
 * body: the host puts it in the inspector, a sheet or a screen.
 */
export function PaymentForm(props: PaymentFormProps): ReactElement {
  const { t } = useTranslation()
  const model = usePaymentForm({
    serviceId: props.serviceId,
    defaultCurrency: props.defaultCurrency,
    onSaved: props.onSaved,
  })
  const [discarding, setDiscarding] = useState(false)
  useDirtyReport(model.dirty, props.onDirtyChange)
  const { draft, errors, shown, serverErrors } = model
  const additional = props.serviceId !== undefined
  const message = (field: FormField, rule: string | null): string | undefined =>
    fieldMessage(t, 'form', field, rule, shown, serverErrors[field])
  const requestClose = (): void => {
    if (model.dirty) {
      setDiscarding(true)
      return
    }
    props.onClose()
  }
  return (
    <>
      <PanelShell
        label={t('payments.occurrences.form.title')}
        title={t('payments.occurrences.form.title')}
        closeLabel={t('payments.occurrences.form.close')}
        onClose={requestClose}
        onSubmit={model.submit}
        notice={
          model.failure === null ? null : (
            <div className={styles.notice}>
              <Alert color="red" role="alert">
                {t('payments.occurrences.form.failed')}
              </Alert>
            </div>
          )
        }
        footer={
          <div className={styles.footerActions}>
            <Button variant="default" onClick={requestClose}>
              {t('payments.occurrences.form.cancel')}
            </Button>
            <Button type="submit" loading={model.pending} disabled={model.pending}>
              {t(
                model.pending
                  ? 'payments.occurrences.form.saving'
                  : 'payments.occurrences.form.save',
              )}
            </Button>
          </div>
        }
      >
        <Stack gap="sm">
          <TextInput
            label={t('payments.occurrences.form.titleField')}
            value={draft.title}
            maxLength={NEW_ONE_OFF_PAYMENT_REQUEST_TITLE_MAX_LENGTH}
            autoComplete="off"
            error={message(FormField.TITLE, errors.title)}
            styles={FIELD_STYLES}
            onChange={(event) => {
              model.change({ title: event.currentTarget.value })
            }}
            onBlur={() => {
              shown.touch(FormField.TITLE)
            }}
          />
          <div className={styles.fieldGrid}>
            <TextInput
              label={t('payments.occurrences.form.amount')}
              description={t('payments.occurrences.form.amountHint')}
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
              label={t('payments.occurrences.form.currency')}
              description={additional ? t('payments.occurrences.form.currencyHint') : undefined}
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
          <div className={styles.fieldGrid}>
            <TextInput
              type="date"
              label={t('payments.occurrences.form.dueDate')}
              description={t('payments.occurrences.form.dueHint')}
              value={draft.dueDate}
              error={message(FormField.DUE_DATE, null)}
              styles={FIELD_STYLES}
              onChange={(event) => {
                model.change({ dueDate: event.currentTarget.value })
              }}
            />
            <MethodSelect
              label={t('payments.occurrences.form.method')}
              noneLabel={t('payments.occurrences.form.methodNone')}
              value={draft.methodId}
              error={message(FormField.METHOD, null)}
              onChange={(methodId) => {
                model.change({ methodId })
              }}
            />
          </div>
          <Textarea
            label={t('payments.occurrences.form.note')}
            value={draft.note}
            autosize
            minRows={1}
            maxRows={4}
            maxLength={NEW_ONE_OFF_PAYMENT_REQUEST_NOTE_MAX_LENGTH}
            error={message(FormField.NOTE, errors.note)}
            onChange={(event) => {
              model.change({ note: event.currentTarget.value })
            }}
          />
          {additional ? (
            <Text size="sm" c="dimmed">
              {t('payments.occurrences.form.inheritedTags')}
            </Text>
          ) : (
            <TagPicker
              label={t('payments.occurrences.form.tags')}
              value={draft.tagIds}
              onChange={(tagIds) => {
                model.change({ tagIds })
              }}
            />
          )}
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
