import { DatePicker, DatesProvider } from '@mantine/dates'
import type { DateStringValue } from '@mantine/dates'
import type { ReactElement } from 'react'
import styles from '../../../due.module.css'
import { PanelMode } from '../panelMode'

interface DueDateCalendarProps {
  readonly mode: PanelMode
  readonly startDate: string | null
  readonly endDate: string | null
  readonly today: string
  readonly locale: string
  readonly onDay: (day: string | null) => void
  readonly onRange: (range: readonly [string | null, string | null]) => void
}

function dayPropsFor(today: string) {
  return (date: DateStringValue) =>
    date === today ? { className: styles.businessToday, 'aria-current': 'date' as const } : {}
}

/** The calendar marks the business "today", never the browser clock. */
export function DueDateCalendar(props: DueDateCalendarProps): ReactElement {
  const dayProps = dayPropsFor(props.today)

  return (
    <DatesProvider settings={{ locale: props.locale }}>
      {props.mode === PanelMode.SINGLE ? (
        <DatePicker
          value={props.startDate}
          defaultDate={props.today}
          getDayProps={dayProps}
          onChange={props.onDay}
        />
      ) : (
        <DatePicker
          type="range"
          value={[props.startDate, props.endDate]}
          defaultDate={props.today}
          getDayProps={dayProps}
          allowSingleDateInRange
          onChange={props.onRange}
        />
      )}
    </DatesProvider>
  )
}
