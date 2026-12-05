import { Button, SimpleGrid, Stack } from '@mantine/core'
import { TimeInput } from '@mantine/dates'
import { IconCheck } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { ChoiceSegmentedControl, FieldError } from '../../../shared/ui'
import { PanelMode } from './duePanel'
import type { TimePanelModel } from './useDuePanel'
import { DuePanelFooter } from './DuePanelFooter'

const TIME_PRESETS = ['09:00', '12:00', '18:00', '21:00'] as const

interface TimeFieldsProps {
  readonly panel: TimePanelModel
}

function TimeFields({ panel }: TimeFieldsProps): ReactElement {
  const { t } = useTranslation()
  return (
    <>
      <TimeInput
        label={t('tasks.due.startTime')}
        value={panel.startTime ?? ''}
        withSeconds={false}
        onChange={(event) => {
          panel.setStartTime(event.currentTarget.value)
        }}
      />
      {panel.mode === PanelMode.RANGE ? (
        <TimeInput
          label={t('tasks.due.endTime')}
          value={panel.endTime ?? ''}
          withSeconds={false}
          onChange={(event) => {
            panel.setEndTime(event.currentTarget.value)
          }}
        />
      ) : null}
    </>
  )
}

interface TimePresetsProps {
  readonly panel: TimePanelModel
}

function TimePresets({ panel }: TimePresetsProps): ReactElement {
  return (
    <SimpleGrid cols={4} spacing="xs">
      {TIME_PRESETS.map((time) => {
        const selected = panel.startTime === time
        return (
          <Button
            key={time}
            variant={selected ? 'light' : 'default'}
            aria-pressed={selected}
            leftSection={selected ? <IconCheck size="1rem" aria-hidden /> : undefined}
            onClick={() => {
              panel.setStartTime(time)
            }}
          >
            {time}
          </Button>
        )
      })}
    </SimpleGrid>
  )
}

interface DueTimePanelProps {
  readonly panel: TimePanelModel
  readonly sameDay: boolean
  readonly onCancel: () => void
  readonly onApply: () => void
}

/**
 * The time panel's content. The choice lives in `useDuePanel` above the
 * desktop/phone switch, so nothing is lost when the shell changes.
 */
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
      <TimePresets panel={panel} />
      <TimeFields panel={panel} />
      {panel.error === null ? null : <FieldError message={t(`tasks.due.error.${panel.error}`)} />}
      <DuePanelFooter onCancel={props.onCancel} onApply={props.onApply} />
    </Stack>
  )
}
