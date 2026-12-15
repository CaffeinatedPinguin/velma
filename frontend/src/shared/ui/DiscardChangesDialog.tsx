import { Button, Group, Stack, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { AppDialog } from './AppDialog'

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
    <AppDialog title={t('common.discardTitle')} onClose={onCancel}>
      <Stack gap="md">
        <Text size="sm">{t('common.discardText')}</Text>
        <Group justify="flex-end" gap="sm">
          <Button variant="default" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
          <Button color="red" onClick={onDiscard}>
            {t('common.discard')}
          </Button>
        </Group>
      </Stack>
    </AppDialog>
  )
}
