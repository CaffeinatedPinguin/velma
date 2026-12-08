import { NativeSelect } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { Recurrence } from '../../../../shared/api/generated/enums'
import { FieldError } from '../../../../shared/ui'
import type { DueDraftModel } from '../useDueDraft'
import styles from '../../due.module.css'

const RECURRENCE_OPTIONS: readonly Recurrence[] = [
  Recurrence.DAILY,
  Recurrence.WEEKDAYS,
  Recurrence.WEEKLY,
  Recurrence.MONTHLY,
  Recurrence.YEARLY,
]

function recurrenceOf(value: string): Recurrence | null {
  return RECURRENCE_OPTIONS.find((option) => option === value) ?? null
}

/** The recurrence row: one native select, so a phone keyboard and tests stay simple. */
export function RecurrenceRow({ model }: { readonly model: DueDraftModel }): ReactElement {
  const { t } = useTranslation()
  return (
    <div className={styles.section}>
      <div className={styles.row}>
        <span className={styles.rowLabel}>{t('tasks.editor.recurrence')}</span>
        <NativeSelect
          aria-label={t('tasks.editor.recurrence')}
          className={styles.rowSelect}
          value={model.recurrence ?? ''}
          data={[
            { value: '', label: t('tasks.due.recurrenceNever') },
            ...RECURRENCE_OPTIONS.map((value) => ({
              value,
              label: t(`tasks.recurrence.${value.toLowerCase()}`),
            })),
          ]}
          onChange={(event) => {
            model.setRecurrence(recurrenceOf(event.currentTarget.value))
          }}
        />
      </div>
      {model.recurrenceRule === null ? null : (
        <div className={styles.sectionError}>
          <FieldError message={t('tasks.due.rule.recurrence')} />
        </div>
      )}
      {model.recurrenceFieldError === undefined ? null : (
        <div className={styles.sectionError}>
          <FieldError message={model.recurrenceFieldError} />
        </div>
      )}
    </div>
  )
}
