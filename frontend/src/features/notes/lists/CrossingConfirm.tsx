import { Button, Stack, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { AppDialog, DialogFooter } from '../../../shared/ui'

export interface CrossingTarget {
  readonly name: string
  readonly encrypted: boolean
}

interface CrossingConfirmProps {
  readonly target: CrossingTarget
  readonly pending: boolean
  readonly onCancel: () => void
  readonly onConfirm: () => void
}

/** Entering or leaving encryption changes what the server can read, so it is confirmed. */
export function CrossingConfirm(props: CrossingConfirmProps): ReactElement {
  const { target, pending, onCancel, onConfirm } = props
  const { t } = useTranslation()
  const key = target.encrypted ? 'notes.move.encrypt' : 'notes.move.decrypt'

  return (
    <AppDialog title={t(`${key}Title`)} onClose={onCancel}>
      <Stack gap="md">
        <Text size="sm">{t(`${key}Text`, { name: target.name })}</Text>
        <DialogFooter>
          <Button variant="default" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
          <Button loading={pending} onClick={onConfirm}>
            {t('notes.move.confirm')}
          </Button>
        </DialogFooter>
      </Stack>
    </AppDialog>
  )
}
