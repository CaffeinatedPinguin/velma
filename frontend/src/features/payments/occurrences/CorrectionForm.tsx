import { Stack } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { CORRECT_PAYMENT_REQUEST_NOTE_MAX_LENGTH } from '../../../shared/api/generated/limits'
import { PaymentStatus } from '../../../shared/api/generated/enums'
import { DiscardChangesDialog, useDirtyReport } from '../../../shared/ui'
import { FormArea, makeBinder } from './binder'
import { FailureKind, FormField } from './failures'
import { AmountField, CurrencyField, DateField, NoteField } from './Fields'
import { FormAlert } from './FormAlert'
import { FormFooter } from './FormFooter'
import { PanelShell } from './PanelShell'
import type { CorrectTextKey } from './correctModel'
import type { PaymentOccurrence } from './state'
import { useCorrectionForm } from './useCorrectionForm'
import type { CorrectionModel } from './useCorrectionForm'
import { useDiscardGuard } from './useDiscardGuard'
import styles from './occurrences.module.css'

interface CorrectionFormProps {
  readonly occurrence: PaymentOccurrence
  readonly onSaved: (occurrence: PaymentOccurrence) => void
  readonly onClose: () => void
  readonly onDirtyChange?: ((dirty: boolean) => void) | undefined
}

function dueHintKey(status: PaymentStatus): string {
  if (status === PaymentStatus.EXPECTED) {
    return 'dueHintExpected'
  }

  return status === PaymentStatus.AWAITING_INVOICE ? 'dueHintAwaiting' : 'dueHintClosed'
}

function CorrectionFields(props: {
  readonly model: CorrectionModel
  readonly status: PaymentStatus
}): ReactElement {
  const { t } = useTranslation()
  const { model } = props
  const bind = makeBinder<CorrectTextKey>(t, FormArea.CORRECT, model)
  const label = (key: string): string => t(`payments.occurrences.correct.${key}`)

  return (
    <Stack gap="sm">
      <div className={styles.fieldGrid}>
        <AmountField
          label={label('amount')}
          binding={bind({ key: 'amount', field: FormField.AMOUNT, rule: model.errors.amount })}
        />
        <CurrencyField
          label={label('currency')}
          binding={bind({
            key: 'currency',
            field: FormField.CURRENCY,
            rule: model.errors.currency,
          })}
        />
      </div>
      <DateField
        label={label('dueDate')}
        description={label(dueHintKey(props.status))}
        binding={bind({ key: 'dueDate', field: FormField.DUE_DATE })}
      />
      <NoteField
        label={label('note')}
        maxLength={CORRECT_PAYMENT_REQUEST_NOTE_MAX_LENGTH}
        binding={bind({ key: 'note', field: FormField.NOTE, rule: model.errors.note })}
      />
    </Stack>
  )
}

/**
 * Correcting a payment: amount, currency, due date and note. Clearing the due
 * date is allowed and explained (the payment then waits for an invoice). A changed
 * draft asks once before it is dropped.
 */
export function CorrectionForm(props: CorrectionFormProps): ReactElement {
  const { t } = useTranslation()
  const model = useCorrectionForm(props.occurrence, props.onSaved)
  const guard = useDiscardGuard(model.dirty, props.onClose)

  useDirtyReport(model.dirty, props.onDirtyChange)
  const missing = model.failure?.kind === FailureKind.MISSING
  const saving = model.pending ? 'saving' : 'save'

  return (
    <>
      <PanelShell
        title={t('payments.occurrences.correct.title')}
        onClose={guard.requestClose}
        onSubmit={model.submit}
        notice={
          model.failure === null ? null : (
            <FormAlert
              message={t(`payments.occurrences.correct.${missing ? 'missing' : 'failed'}`)}
            />
          )
        }
        footer={
          <FormFooter
            saveLabel={t(`payments.occurrences.correct.${saving}`)}
            pending={model.pending}
            disabled={!model.dirty}
            onCancel={guard.requestClose}
          />
        }
      >
        <CorrectionFields model={model} status={props.occurrence.status} />
      </PanelShell>
      {guard.asking ? (
        <DiscardChangesDialog onCancel={guard.keepEditing} onDiscard={props.onClose} />
      ) : null}
    </>
  )
}
