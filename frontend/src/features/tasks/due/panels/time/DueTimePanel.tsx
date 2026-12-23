import { Stack } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { ChoiceSegmentedControl, FieldError } from '../../../../../shared/ui'
import { DuePanelFooter } from '../DuePanelFooter'
import { PanelMode } from '../panelMode'
import { TimeFields } from './TimeFields'
import { TimePresets } from './TimePresets'
import type { TimePanelModel } from './useDueTimePanel'

interface DueTimePanelProps {
  readonly panel: TimePanelModel
  readonly onCancel: () => void
  readonly onApply: () => void
}

/** The time panel's content; its choice lives above the desktop/phone switch. */
export function DueTimePanel(props: DueTimePanelProps): ReactElement {
  const { t } = useTranslation()
  const { panel } = props

  return (
    <Stack gap="md">
      <ChoiceSegmentedControl<PanelMode>
        label={t('tasks.due.time')}
        value={panel.mode}
        options={[
          { value: PanelMode.SINGLE, label: t('tasks.due.hour') },
          { value: PanelMode.RANGE, label: t('tasks.due.timeRange') },
        ]}
        onChange={panel.setMode}
      />
      <TimePresets startTime={panel.startTime} onPreset={panel.setStartTime} />
      <TimeFields
        mode={panel.mode}
        startTime={panel.startTime}
        endTime={panel.endTime}
        onStart={panel.setStartTime}
        onEnd={panel.setEndTime}
      />
      {panel.error === null ? null : <FieldError message={t(`tasks.due.error.${panel.error}`)} />}
      <DuePanelFooter onCancel={props.onCancel} onApply={props.onApply} />
    </Stack>
  )
}
