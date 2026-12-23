import { Button, Group, NumberInput, Pill, UnstyledButton } from '@mantine/core'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FieldError, FieldWarning } from '../../../../shared/ui'
import {
  REMINDER_MAX_COUNT,
  REMINDER_MINUTES_MAX,
  REMINDER_MINUTES_MIN,
  REMINDER_PRESETS,
  reminderText,
} from '../../taskEditor/taskEditorReminders'
import type { DueDraftModel } from '../useDueDraft'
import styles from '../../due.module.css'

const STEP = 1

function ReminderChips({ model }: { readonly model: DueDraftModel }): ReactElement {
  const { t } = useTranslation()

  return (
    <Group gap="xs" className={styles.reminderChips}>
      {model.reminders.map((minutes) => (
        <Pill
          key={minutes}
          size="sm"
          className={styles.reminderChip}
          withRemoveButton
          removeButtonProps={{
            'aria-hidden': false,
            tabIndex: 0,
            'aria-label': t('tasks.editor.remindersSheet.remove', { minutes }),
          }}
          onRemove={() => {
            model.removeReminder(minutes)
          }}
        >
          {t('tasks.due.reminderBefore', { value: reminderText(minutes, t) })}
        </Pill>
      ))}
    </Group>
  )
}

function reminderDisabled(model: DueDraftModel, minutes: number): boolean {
  return model.reminders.includes(minutes) || model.reminders.length >= REMINDER_MAX_COUNT
}

function ReminderPresets({ model }: { readonly model: DueDraftModel }): ReactElement {
  const { t } = useTranslation()

  return (
    <Group gap="xs" className={styles.reminderPresets}>
      {REMINDER_PRESETS.map((preset) => (
        <Button
          key={preset.key}
          variant="default"
          size="compact-xs"
          className={styles.reminderPreset}
          disabled={reminderDisabled(model, preset.minutes)}
          onClick={() => {
            model.addReminder(preset.minutes)
          }}
        >
          {t(`tasks.editor.remindersSheet.preset.${preset.key}`)}
        </Button>
      ))}
    </Group>
  )
}

function CustomReminder({ model }: { readonly model: DueDraftModel }): ReactElement {
  const { t } = useTranslation()
  const [minutes, setMinutes] = useState<number | string>('')

  return (
    <Group align="flex-end" gap="sm" className={styles.customReminder}>
      <NumberInput
        label={t('tasks.editor.remindersSheet.minutes')}
        value={minutes}
        onChange={setMinutes}
        min={REMINDER_MINUTES_MIN}
        max={REMINDER_MINUTES_MAX}
        step={STEP}
        style={{ flex: 1 }}
      />
      <Button
        disabled={model.reminders.length >= REMINDER_MAX_COUNT}
        onClick={() => {
          const value = typeof minutes === 'number' ? minutes : Number(minutes)

          if (model.addReminder(value)) {
            setMinutes('')
          }
        }}
      >
        {t('tasks.editor.remindersSheet.add')}
      </Button>
    </Group>
  )
}

function countTextOf(model: DueDraftModel, t: (key: string) => string): string | number {
  return model.reminders.length === 0 ? t('tasks.due.remindersNone') : model.reminders.length
}

function ReminderErrors({ model }: { readonly model: DueDraftModel }): ReactElement {
  return (
    <>
      {model.reminderInputError === null ? null : (
        <div className={styles.sectionError}>
          <FieldError message={model.reminderInputError} />
        </div>
      )}
      {model.remindersFieldError === undefined ? null : (
        <div className={styles.sectionError}>
          <FieldError message={model.remindersFieldError} />
        </div>
      )}
    </>
  )
}

/** The ready values and the own-value field; only for a due value that allows reminders. */
function ReminderControls({ model }: { readonly model: DueDraftModel }): ReactElement {
  const { t } = useTranslation()
  const [adding, setAdding] = useState(false)

  return (
    <>
      <ReminderPresets model={model} />
      {adding ? (
        <CustomReminder model={model} />
      ) : (
        <UnstyledButton
          className={styles.addLink}
          onClick={() => {
            setAdding(true)
          }}
        >
          + {t('tasks.due.addReminder')}
        </UnstyledButton>
      )}
    </>
  )
}

/**
 * The reminders row, the chosen values and the ready ones; one place for the API
 * rules. A due value without reminders shows only the reason; chosen values stay
 * removable.
 */
export function RemindersSection({ model }: { readonly model: DueDraftModel }): ReactElement {
  const { t } = useTranslation()
  const unavailable = model.reminderRule !== null

  return (
    <div className={styles.section}>
      <div className={styles.row}>
        <span className={styles.rowLabel}>{t('tasks.editor.reminders')}</span>
        {unavailable ? null : <span className={styles.rowValue}>{countTextOf(model, t)}</span>}
      </div>
      {model.reminders.length === 0 ? null : <ReminderChips model={model} />}
      {unavailable ? (
        <div className={styles.sectionError}>
          <FieldWarning message={t('tasks.due.rule.reminders')} />
        </div>
      ) : (
        <ReminderControls model={model} />
      )}
      <ReminderErrors model={model} />
    </div>
  )
}
