import { Stack } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { ChoiceSegmentedControl, FieldError } from '../../../../../shared/ui'
import { DuePanelFooter } from '../DuePanelFooter'
import { PanelMode } from '../panelMode'
import { DueDateCalendar } from './DueDateCalendar'
import type { DatePanelModel } from './useDueDatePanel'

interface DueDatePanelProps {
  readonly panel: DatePanelModel
  readonly today: string
  readonly locale: string
  readonly onCancel: () => void
  readonly onApply: () => void
}

/** The date panel's content; its choice lives above the desktop/phone switch. */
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
      <DueDateCalendar
        mode={panel.mode}
        startDate={panel.startDate}
        endDate={panel.endDate}
        today={props.today}
        locale={props.locale}
        onDay={panel.setDay}
        onRange={panel.setRange}
      />
      {panel.error === null ? null : <FieldError message={t(`tasks.due.error.${panel.error}`)} />}
      <DuePanelFooter onCancel={props.onCancel} onApply={props.onApply} />
    </Stack>
  )
}
