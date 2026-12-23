import { TimeInput } from '@mantine/dates'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { PanelMode } from '../panelMode'
import styles from '../../../due.module.css'

interface TimeFieldProps {
  readonly label: string
  readonly value: string | null
  readonly onChange: (value: string) => void
}

function TimeField({ label, value, onChange }: TimeFieldProps): ReactElement {
  return (
    <div className={styles.fieldRow}>
      <span className={styles.rowLabel}>{label}</span>
      <TimeInput
        aria-label={label}
        className={styles.timeField}
        value={value ?? ''}
        withSeconds={false}
        onChange={(event) => {
          onChange(event.currentTarget.value)
        }}
      />
    </div>
  )
}

interface TimeFieldsProps {
  readonly mode: PanelMode
  readonly startTime: string | null
  readonly endTime: string | null
  readonly onStart: (value: string) => void
  readonly onEnd: (value: string) => void
}

/** The exact hours; the end field only exists in range mode. */
export function TimeFields(props: TimeFieldsProps): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      <TimeField
        label={props.mode === PanelMode.RANGE ? t('tasks.due.startTime') : t('tasks.due.otherTime')}
        value={props.startTime}
        onChange={props.onStart}
      />
      {props.mode === PanelMode.RANGE ? (
        <TimeField label={t('tasks.due.endTime')} value={props.endTime} onChange={props.onEnd} />
      ) : null}
    </>
  )
}
