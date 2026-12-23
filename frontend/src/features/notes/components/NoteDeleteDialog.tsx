import { Alert, Button, Stack, Text } from '@mantine/core'
import { IconTrash } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AppDialog, DialogFooter } from '../../../shared/ui'
import { useDeleteNote } from '../api/notes.queries'

interface NoteDeleteDialogProps {
  readonly noteId: string
  readonly onClose: () => void
  readonly onDeleted: () => void
}

interface DeleteFailureProps {
  readonly onRetry: () => void
}

function DeleteFailure({ onRetry }: DeleteFailureProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Alert color="red" title={t('notes.editor.deleteError')}>
      <Button variant="default" onClick={onRetry}>
        {t('notes.editor.retry')}
      </Button>
    </Alert>
  )
}

export function NoteDeleteDialog({
  noteId,
  onClose,
  onDeleted,
}: NoteDeleteDialogProps): ReactElement {
  const { t } = useTranslation()
  const remove = useDeleteNote()
  const [failed, setFailed] = useState(false)

  const confirm = (): void => {
    setFailed(false)
    remove.mutate(noteId, {
      onSuccess: onDeleted,
      onError: () => {
        setFailed(true)
      },
    })
  }

  return (
    <AppDialog title={t('notes.editor.deleteTitle')} onClose={onClose} icon={IconTrash}>
      <Stack gap="md">
        <Text size="sm">{t('notes.editor.deleteText')}</Text>
        {failed ? <DeleteFailure onRetry={confirm} /> : null}
        <DialogFooter>
          <Button variant="default" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button color="red" loading={remove.isPending} onClick={confirm}>
            {t('notes.editor.deleteConfirm')}
          </Button>
        </DialogFooter>
      </Stack>
    </AppDialog>
  )
}
