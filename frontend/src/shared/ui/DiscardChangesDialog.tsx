import { Button, Stack, Text } from '@mantine/core'
import { IconAlertTriangle } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { AppDialog } from './AppDialog'
import { DialogFooter } from './DialogFooter'

interface DiscardChangesDialogProps {
  readonly onCancel: () => void
  readonly onDiscard: () => void
}

// The one confirmation for dropping a changed draft (ADR 0008, "Mobile i edytory").
export function DiscardChangesDialog({
  onCancel,
  onDiscard,
}: DiscardChangesDialogProps): ReactElement {
  const { t } = useTranslation()

  return (
    <AppDialog title={t('common.discardTitle')} onClose={onCancel} icon={IconAlertTriangle}>
      <Stack gap="md">
        <Text size="sm">{t('common.discardText')}</Text>
        <DialogFooter>
          <Button variant="default" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
          <Button color="red" onClick={onDiscard}>
            {t('common.discard')}
          </Button>
        </DialogFooter>
      </Stack>
    </AppDialog>
  )
}
