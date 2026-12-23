import { Button, Stack, Text } from '@mantine/core'
import { IconTrash } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { AppDialog, DialogFooter, TOUCH_TARGET_REM } from '../../../shared/ui'
import type { PushoverModel } from '../model'

interface PushoverDeleteDialogProps {
  readonly model: PushoverModel
}

// Removing the keys is irreversible: the section asks first, and the dialog
// stays open while the server confirms.
export function PushoverDeleteDialog({ model }: PushoverDeleteDialogProps): ReactElement {
  const { t } = useTranslation()

  return (
    <AppDialog
      title={t('notifications.pushover.deleteTitle')}
      onClose={model.cancelRemove}
      icon={IconTrash}
    >
      <Stack gap="md">
        <Text size="sm">{t('notifications.pushover.deleteText')}</Text>
        <DialogFooter>
          <Button
            variant="default"
            onClick={model.cancelRemove}
            style={{ minHeight: TOUCH_TARGET_REM }}
          >
            {t('common.cancel')}
          </Button>
          <Button
            color="red"
            loading={model.deleting}
            onClick={model.remove}
            style={{ minHeight: TOUCH_TARGET_REM }}
          >
            {t('notifications.pushover.deleteConfirm')}
          </Button>
        </DialogFooter>
      </Stack>
    </AppDialog>
  )
}
