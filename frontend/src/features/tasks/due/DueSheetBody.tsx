import { Button, Group, Stack, Switch } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { FieldError, TOUCH_TARGET_REM } from '../../../shared/ui'
import { DuePresets } from './DuePresets'
import { DueTiles } from './DueTiles'
import type { DueDraftModel } from './useDueDraft'

interface DueSheetFooterProps {
  readonly model: DueDraftModel
  readonly isPhone: boolean
  readonly onCancel: () => void
  readonly panelOpen: boolean
}

function DueSheetFooter({
  model,
  isPhone,
  onCancel,
  panelOpen,
}: DueSheetFooterProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Group justify="space-between" gap="sm">
      {isPhone ? (
        <Button
          variant="subtle"
          onClick={model.clear}
          disabled={!model.dirty}
          style={{ minHeight: TOUCH_TARGET_REM }}
        >
          {t('tasks.due.clear')}
        </Button>
      ) : null}
      <Group gap="sm" ml="auto">
        <Button variant="default" onClick={onCancel} style={{ minHeight: TOUCH_TARGET_REM }}>
          {t('common.cancel')}
        </Button>
        <Button
          onClick={model.confirm}
          disabled={!model.canConfirm || panelOpen}
          style={{ minHeight: TOUCH_TARGET_REM }}
        >
          {t('tasks.due.done')}
        </Button>
      </Group>
    </Group>
  )
}

interface DueSheetEditorProps {
  readonly model: DueDraftModel
  readonly locale: string
  readonly today: string
  readonly message: string | null
  readonly onOpenDate: () => void
  readonly onOpenTime: () => void
}

function DueSheetEditor(props: DueSheetEditorProps): ReactElement {
  const { t } = useTranslation()
  const { model } = props
  return (
    <>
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
      {props.message === null ? null : <FieldError message={props.message} />}
    </>
  )
}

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
 * on the phone the caller renders that panel as a separate bottom sheet.
 */
export function DueSheetBody(props: DueSheetBodyProps): ReactElement {
  const { t } = useTranslation()
  const { model } = props
  const message =
    model.fieldError ?? (model.error === null ? null : t(`tasks.due.error.${model.error}`))
  return (
    <Group align="flex-start" wrap="nowrap" gap="lg">
      <Stack gap="md" style={{ flex: 1, minWidth: 0 }}>
        <DueSheetEditor
          model={model}
          locale={props.locale}
          today={props.today}
          message={message}
          onOpenDate={props.onOpenDate}
          onOpenTime={props.onOpenTime}
        />
        <DueSheetFooter
          model={model}
          isPhone={props.isPhone}
          onCancel={props.onCancel}
          panelOpen={props.panel !== null}
        />
      </Stack>
      {props.panel}
    </Group>
  )
}
