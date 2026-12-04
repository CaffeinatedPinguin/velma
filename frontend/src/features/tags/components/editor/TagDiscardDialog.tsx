import { Button, Group, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TagDialog } from '../TagDialog'

interface TagDiscardDialogProps {
  readonly onCancel: () => void
  readonly onDiscard: () => void
}

export function TagDiscardDialog({ onCancel, onDiscard }: TagDiscardDialogProps): ReactElement {
  const { t } = useTranslation()
  return (
    <TagDialog title={t('tags.discardTitle')} onClose={onCancel}>
      <Group justify="space-between" gap="sm">
        <Text size="sm">{t('tags.discardText')}</Text>
        <Group gap="sm">
          <Button variant="default" onClick={onCancel}>
            {t('tags.cancel')}
          </Button>
          <Button color="red" onClick={onDiscard}>
            {t('tags.discard')}
          </Button>
        </Group>
      </Group>
    </TagDialog>
  )
}
