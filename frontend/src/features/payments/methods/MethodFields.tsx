import { Checkbox, Stack, TextInput } from '@mantine/core'
import type { TFunction } from 'i18next'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import {
  PAYMENT_METHOD_REQUEST_BANK_NAME_MAX_LENGTH,
  PAYMENT_METHOD_REQUEST_NAME_MAX_LENGTH,
} from '../../../shared/api/generated/limits'
import { ChoiceSegmentedControl, TOUCH_TARGET_REM } from '../../../shared/ui'
import {
  expiryInput,
  hasOwnReminder,
  LAST_FOUR_LENGTH,
  lastFourInput,
  PaymentMethodType,
  ReminderMode,
} from './model'
import type { MethodDraftErrors } from './model'
import type { MethodEditorModel } from './useMethodEditor'
import styles from './methods.module.css'

const FIELD_STYLES = { input: { minHeight: TOUCH_TARGET_REM } }
const KINDS = [
  PaymentMethodType.CARD,
  PaymentMethodType.BANK_ACCOUNT,
  PaymentMethodType.PAYPAL,
  PaymentMethodType.CASH,
  PaymentMethodType.OTHER,
] as const
const MODES = [ReminderMode.INHERIT, ReminderMode.CUSTOM, ReminderMode.OFF] as const
const REMINDER_DAYS_MAX_LENGTH = 3

interface FieldsProps {
  readonly model: MethodEditorModel
}

/** The message of a field: a client rule once the field was left, else what the server said. */
function fieldError(
  t: TFunction,
  model: MethodEditorModel,
  field: keyof MethodDraftErrors,
): string | undefined {
  const rule = model.errors[field]
  if (rule !== null && model.shown.has(field)) {
    return t(`payments.methods.validation.${rule}`)
  }
  const code = model.serverErrors[field]
  if (code === undefined) {
    return undefined
  }
  return t(`payments.error.${code}`, { defaultValue: t('payments.methods.validation.server') })
}

function KindField({ model }: FieldsProps): ReactElement {
  const { t } = useTranslation()
  return (
    <ChoiceSegmentedControl<PaymentMethodType>
      label={t('payments.methods.field.kind')}
      value={model.draft.type}
      disabled={model.locked}
      fullWidth
      options={KINDS.map((kind) => ({
        value: kind,
        label: t(`payments.methods.kindShort.${kind}`),
      }))}
      onChange={(type) => {
        model.change({ type })
      }}
    />
  )
}

function LastFourField({ model }: FieldsProps): ReactElement {
  const { t } = useTranslation()
  return (
    <TextInput
      label={t('payments.methods.field.lastFour')}
      value={model.draft.lastFour}
      disabled={model.locked}
      // Only the last four digits are ever typed: digits only, never saved by the browser.
      inputMode="numeric"
      autoComplete="off"
      maxLength={LAST_FOUR_LENGTH}
      error={fieldError(t, model, 'lastFour')}
      styles={FIELD_STYLES}
      onChange={(event) => {
        model.change({ lastFour: lastFourInput(event.currentTarget.value) })
      }}
      onBlur={() => {
        model.touch('lastFour')
      }}
    />
  )
}

function ExpiryField({ model }: FieldsProps): ReactElement {
  const { t } = useTranslation()
  return (
    <TextInput
      label={t('payments.methods.field.expiry')}
      placeholder={t('payments.methods.field.expiryPlaceholder')}
      value={model.draft.expiry}
      disabled={model.locked}
      inputMode="numeric"
      autoComplete="off"
      error={fieldError(t, model, 'expiry')}
      styles={FIELD_STYLES}
      onChange={(event) => {
        model.change({ expiry: expiryInput(event.currentTarget.value) })
      }}
      onBlur={() => {
        model.touch('expiry')
      }}
    />
  )
}

function CardFields({ model }: FieldsProps): ReactElement {
  const { t } = useTranslation()
  return (
    <>
      <div className={styles.fieldGrid}>
        <LastFourField model={model} />
        <ExpiryField model={model} />
      </div>
      {model.locked ? (
        <p className={styles.lockedNote} role="note">
          {t('payments.methods.locked')}
        </p>
      ) : null}
      <Checkbox
        label={t('payments.methods.field.singleUse')}
        description={t('payments.methods.field.singleUseHint')}
        checked={model.draft.singleUse}
        disabled={model.locked}
        onChange={(event) => {
          model.change({ singleUse: event.currentTarget.checked })
        }}
      />
    </>
  )
}

function ReminderFields({ model }: FieldsProps): ReactElement {
  const { t } = useTranslation()
  const { draft } = model
  return (
    <>
      <h3 className={styles.sectionTitle}>{t('payments.methods.reminder.heading')}</h3>
      <ChoiceSegmentedControl<ReminderMode>
        label={t('payments.methods.reminder.label')}
        value={draft.reminderMode}
        fullWidth
        options={MODES.map((mode) => ({
          value: mode,
          label: t(`payments.methods.reminder.${mode.toLowerCase()}`),
        }))}
        onChange={(reminderMode) => {
          model.change({ reminderMode })
        }}
      />
      {draft.reminderMode === ReminderMode.CUSTOM ? (
        <TextInput
          label={t('payments.methods.reminder.days')}
          value={draft.reminderDays}
          inputMode="numeric"
          autoComplete="off"
          maxLength={REMINDER_DAYS_MAX_LENGTH}
          error={fieldError(t, model, 'reminderDays')}
          styles={FIELD_STYLES}
          onChange={(event) => {
            model.change({ reminderDays: event.currentTarget.value.replace(/\D/g, '') })
          }}
          onBlur={() => {
            model.touch('reminderDays')
          }}
        />
      ) : null}
    </>
  )
}

function BankField({ model }: FieldsProps): ReactElement {
  const { t } = useTranslation()
  return (
    <TextInput
      label={t('payments.methods.field.bank')}
      value={model.draft.bankName}
      autoComplete="off"
      maxLength={PAYMENT_METHOD_REQUEST_BANK_NAME_MAX_LENGTH + 1}
      error={fieldError(t, model, 'bankName')}
      styles={FIELD_STYLES}
      onChange={(event) => {
        model.change({ bankName: event.currentTarget.value })
      }}
      onBlur={() => {
        model.touch('bankName')
      }}
    />
  )
}

function PaypalField({ model }: FieldsProps): ReactElement {
  const { t } = useTranslation()
  return (
    <TextInput
      label={t('payments.methods.field.email')}
      type="email"
      value={model.draft.paypalEmail}
      autoComplete="off"
      error={fieldError(t, model, 'paypalEmail')}
      styles={FIELD_STYLES}
      onChange={(event) => {
        model.change({ paypalEmail: event.currentTarget.value })
      }}
      onBlur={() => {
        model.touch('paypalEmail')
      }}
    />
  )
}

function KindSpecificFields({ model }: FieldsProps): ReactElement | null {
  switch (model.draft.type) {
    case PaymentMethodType.CARD:
      return <CardFields model={model} />
    case PaymentMethodType.BANK_ACCOUNT:
      return <BankField model={model} />
    case PaymentMethodType.PAYPAL:
      return <PaypalField model={model} />
    case PaymentMethodType.CASH:
    case PaymentMethodType.OTHER:
      return null
  }
}

/** The kind, the name and the fields of the kind; the form of both a new and an existing method. */
export function MethodFields({ model }: FieldsProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Stack gap="sm">
      <KindField model={model} />
      <TextInput
        label={t('payments.methods.field.name')}
        value={model.draft.name}
        autoComplete="off"
        maxLength={PAYMENT_METHOD_REQUEST_NAME_MAX_LENGTH + 1}
        data-autofocus
        error={fieldError(t, model, 'name')}
        styles={FIELD_STYLES}
        onChange={(event) => {
          model.change({ name: event.currentTarget.value })
        }}
        onBlur={() => {
          model.touch('name')
        }}
      />
      <KindSpecificFields model={model} />
      {hasOwnReminder(model.draft) ? <ReminderFields model={model} /> : null}
    </Stack>
  )
}
