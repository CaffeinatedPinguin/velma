import { Stack } from '@mantine/core'
import { DatePicker, DatesProvider } from '@mantine/dates'
import type { DateStringValue } from '@mantine/dates'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { ChoiceSegmentedControl, FieldError } from '../../../shared/ui'
import styles from '../due.module.css'
import { PanelMode } from './duePanel'
import type { DatePanelModel } from './useDuePanel'
import { DuePanelFooter } from './DuePanelFooter'

interface DueDatePanelProps {
  readonly panel: DatePanelModel
  readonly today: string
  readonly locale: string
  readonly onCancel: () => void
  readonly onApply: () => void
}

function dayPropsFor(today: string) {
  return (date: DateStringValue) =>
    date === today ? { className: styles.businessToday, 'aria-current': 'date' as const } : {}
}

interface DateCalendarProps {
  readonly panel: DatePanelModel
  readonly today: string
  readonly locale: string
}

function DateCalendar({ panel, today, locale }: DateCalendarProps): ReactElement {
  const dayProps = dayPropsFor(today)
  return (
    <DatesProvider settings={{ locale }}>
      {panel.mode === PanelMode.SINGLE ? (
        <DatePicker
          value={panel.startDate}
          defaultDate={today}
          getDayProps={dayProps}
          onChange={panel.setDay}
        />
      ) : (
        <DatePicker
          type="range"
          value={[panel.startDate, panel.endDate]}
          defaultDate={today}
          getDayProps={dayProps}
          allowSingleDateInRange
          onChange={panel.setRange}
        />
      )}
    </DatesProvider>
  )
}

/**
 * The date panel's content. The choice lives in `useDuePanel` above the
 * desktop/phone switch, so this component stays stateless.
 */
export function DueDatePanel(props: DueDatePanelProps): ReactElement {
  const { t } = useTranslation()
  const { panel } = props
  return (
    <Stack gap="md">
      <ChoiceSegmentedControl<PanelMode>
        label={t('tasks.due.date')}
        value={panel.mode}
        options={[
          { value: PanelMode.SINGLE, label: t('tasks.due.singleDay') },
          { value: PanelMode.RANGE, label: t('tasks.due.dateRange') },
        ]}
        onChange={panel.setMode}
      />
      <DateCalendar panel={panel} today={props.today} locale={props.locale} />
      {panel.error === null ? null : <FieldError message={t(`tasks.due.error.${panel.error}`)} />}
      <DuePanelFooter onCancel={props.onCancel} onApply={props.onApply} />
    </Stack>
  )
}
