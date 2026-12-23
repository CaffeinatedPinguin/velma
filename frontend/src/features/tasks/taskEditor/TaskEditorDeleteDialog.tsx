import { Alert, Button, Stack, Text } from '@mantine/core'
import { IconTrash } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { AppDialog, DialogFooter } from '../../../shared/ui'

interface TaskEditorDeleteDialogProps {
  readonly title: string
  readonly error: string | null
  readonly pending: boolean
  readonly onClose: () => void
  readonly onConfirm: () => void
}

export function TaskEditorDeleteDialog({
  title,
  error,
  pending,
  onClose,
  onConfirm,
}: TaskEditorDeleteDialogProps): ReactElement {
  const { t } = useTranslation()

  return (
    <AppDialog title={title} onClose={onClose} icon={IconTrash}>
      <Stack gap="md">
        <Text size="sm">{t('tasks.editor.deleteText')}</Text>
        {error === null ? null : <Alert color="red">{error}</Alert>}
        <DialogFooter>
          <Button variant="default" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button color="red" loading={pending} onClick={onConfirm}>
            {t('tasks.editor.delete')}
          </Button>
        </DialogFooter>
      </Stack>
    </AppDialog>
  )
}
