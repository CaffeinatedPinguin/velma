import { Group, Stack, Switch } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { FieldError, TOUCH_TARGET_REM } from '../../../../shared/ui'
import type { DueDraftModel } from '../useDueDraft'
import { DuePresets } from './DuePresets'
import { DueSheetFooter } from './DueSheetFooter'
import { DueTiles } from './DueTiles'

interface DueSheetBodyProps {
  readonly model: DueDraftModel
  readonly locale: string
  readonly today: string
  readonly panel: ReactNode
  readonly isPhone: boolean
  readonly onCancel: () => void
  readonly onOpenDate: () => void
  readonly onOpenTime: () => void
}

/**
 * The main sheet. On desktop an open nested panel is a card beside this column;
 * on the phone the panel is a separate bottom sheet.
 */
export function DueSheetBody(props: DueSheetBodyProps): ReactElement {
  const { t } = useTranslation()
  const { model } = props
  const message =
    model.fieldError ?? (model.error === null ? null : t(`tasks.due.error.${model.error}`))
  return (
    <Group align="flex-start" wrap="nowrap" gap="lg">
      <Stack gap="md" style={{ flex: 1, minWidth: 0 }}>
        <DuePresets onPreset={model.applyPreset} draft={model.draft} today={props.today} />
        <DueTiles
          model={model}
          locale={props.locale}
          onOpenDate={props.onOpenDate}
          onOpenTime={props.onOpenTime}
        />
        <Switch
          label={t('tasks.due.allDay')}
          checked={model.draft.startTime === null}
          onChange={(event) => {
            model.setAllDay(event.currentTarget.checked)
          }}
          style={{ minHeight: TOUCH_TARGET_REM }}
        />
        {message === null ? null : <FieldError message={message} />}
        <DueSheetFooter
          isPhone={props.isPhone}
          panelOpen={props.panel !== null}
          dirty={model.dirty}
          canConfirm={model.canConfirm}
          onClear={model.clear}
          onCancel={props.onCancel}
          onConfirm={model.confirm}
        />
      </Stack>
      {props.panel}
    </Group>
  )
}
