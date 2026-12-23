import { Stack, TextInput } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { ChoiceSegmentedControl } from '../../../shared/ui'
import { TagPicker } from '../../tags'
import { DateField } from './fields'
import { FIELD_STYLES } from './fieldStyles'
import { DEFAULT_REMINDER_DAYS, ReminderMode } from './model'
import type { ReminderDraft, ServiceDraft } from './model'
import type { ServiceFormModel } from './useServiceForm'
import { ServiceField } from './validation'
import styles from './services.module.css'

const MODES = [ReminderMode.INHERIT, ReminderMode.CUSTOM, ReminderMode.OFF] as const
const DAYS_MAX_LENGTH = 3

/** The three reminders: which draft key holds each, which error field belongs to it. */
const REMINDERS = [
  { key: 'dueSoon', field: ServiceField.DUE_SOON_DAYS },
  { key: 'missingInvoice', field: ServiceField.MISSING_INVOICE_DAYS },
  { key: 'serviceEnd', field: ServiceField.SERVICE_END_DAYS },
] as const

type ReminderKey = (typeof REMINDERS)[number]['key']

function withMode(reminder: ReminderDraft, mode: ReminderMode): ReminderDraft {
  const needsDays = mode === ReminderMode.CUSTOM && reminder.days.trim() === ''

  return { mode, days: needsDays ? DEFAULT_REMINDER_DAYS : reminder.days }
}

interface ReminderRowProps {
  readonly name: ReminderKey
  readonly field: ServiceField
  readonly model: ServiceFormModel
}

function ReminderRow({ name, field, model }: ReminderRowProps): ReactElement {
  const { t } = useTranslation()
  const reminder: ServiceDraft[ReminderKey] = model.draft[name]
  const label = t(`payments.services.reminders.${name}`)

  return (
    <div className={styles.reminderRow}>
      <ChoiceSegmentedControl<ReminderMode>
        label={label}
        value={reminder.mode}
        fullWidth
        options={MODES.map((mode) => ({
          value: mode,
          label: t(`payments.services.reminders.${mode}`),
        }))}
        onChange={(mode) => {
          model.change({ [name]: withMode(reminder, mode) })
        }}
      />
      {reminder.mode === ReminderMode.CUSTOM ? (
        <TextInput
          label={t('payments.services.reminders.days', { name: label })}
          value={reminder.days}
          inputMode="numeric"
          autoComplete="off"
          maxLength={DAYS_MAX_LENGTH}
          error={model.message(field)}
          styles={FIELD_STYLES}
          onChange={(event) => {
            model.change({
              [name]: { ...reminder, days: event.currentTarget.value.replace(/\D/g, '') },
            })
          }}
          onBlur={() => {
            model.touch(field)
          }}
        />
      ) : null}
    </div>
  )
}

const YES = 'yes'
const NO = 'no'

function EndSection({ model }: { readonly model: ServiceFormModel }): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      <h3 className={styles.sectionTitle}>{t('payments.services.field.endHeading')}</h3>
      <DateField
        label={t('payments.services.field.endDate')}
        value={model.draft.endDate}
        error={model.message(ServiceField.END_DATE)}
        onChange={(endDate) => {
          model.change({ endDate })
        }}
        onBlur={() => {
          model.touch(ServiceField.END_DATE)
        }}
      />
      <ChoiceSegmentedControl<string>
        label={t('payments.services.field.autoRenew')}
        value={model.draft.autoRenew ? YES : NO}
        fullWidth
        options={[
          { value: YES, label: t('payments.services.yes') },
          { value: NO, label: t('payments.services.no') },
        ]}
        onChange={(value) => {
          model.change({ autoRenew: value === YES })
          model.touch(ServiceField.END_DATE)
        }}
      />
    </>
  )
}

/** The "Więcej" tab: tags, reminders, and the end and the renewal. */
export function MoreFields({ model }: { readonly model: ServiceFormModel }): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="sm">
      <h3 className={styles.sectionTitle}>{t('payments.services.field.tagsHeading')}</h3>
      <TagPicker
        value={model.draft.tagIds}
        error={model.message(ServiceField.TAGS)}
        onChange={(tagIds) => {
          model.change({ tagIds })
        }}
      />
      <h3 className={styles.sectionTitle}>{t('payments.services.reminders.heading')}</h3>
      {REMINDERS.map(({ key, field }) => (
        <ReminderRow key={key} name={key} field={field} model={model} />
      ))}
      <EndSection model={model} />
    </Stack>
  )
}
