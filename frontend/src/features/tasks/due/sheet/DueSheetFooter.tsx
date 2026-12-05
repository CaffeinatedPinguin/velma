import { Button, Group } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TOUCH_TARGET_REM } from '../../../../shared/ui'

interface DueSheetFooterProps {
  readonly isPhone: boolean
  readonly panelOpen: boolean
  readonly dirty: boolean
  readonly canConfirm: boolean
  readonly onClear: () => void
  readonly onCancel: () => void
  readonly onConfirm: () => void
}

/** The main sheet's actions; Done waits while a nested panel holds a choice. */
export function DueSheetFooter(props: DueSheetFooterProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Group justify="space-between" gap="sm">
      {props.isPhone ? (
        <Button
          variant="subtle"
          onClick={props.onClear}
          disabled={!props.dirty}
          style={{ minHeight: TOUCH_TARGET_REM }}
        >
          {t('tasks.due.clear')}
        </Button>
      ) : null}
      <Group gap="sm" ml="auto">
        <Button variant="default" onClick={props.onCancel} style={{ minHeight: TOUCH_TARGET_REM }}>
          {t('common.cancel')}
        </Button>
        <Button
          onClick={props.onConfirm}
          disabled={!props.canConfirm || props.panelOpen}
          style={{ minHeight: TOUCH_TARGET_REM }}
        >
          {t('tasks.due.done')}
        </Button>
      </Group>
    </Group>
  )
}
