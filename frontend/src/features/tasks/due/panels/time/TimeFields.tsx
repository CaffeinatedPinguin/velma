import { TimeInput } from '@mantine/dates'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { PanelMode } from '../panelMode'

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
      <TimeInput
        label={t('tasks.due.startTime')}
        value={props.startTime ?? ''}
        withSeconds={false}
        onChange={(event) => {
          props.onStart(event.currentTarget.value)
        }}
      />
      {props.mode === PanelMode.RANGE ? (
        <TimeInput
          label={t('tasks.due.endTime')}
          value={props.endTime ?? ''}
          withSeconds={false}
          onChange={(event) => {
            props.onEnd(event.currentTarget.value)
          }}
        />
      ) : null}
    </>
  )
}
