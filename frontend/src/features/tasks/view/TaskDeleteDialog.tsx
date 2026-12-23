import { Alert, Button, Stack, Text } from '@mantine/core'
import { IconTrash } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { AppDialog, DialogFooter } from '../../../shared/ui'
import { useDeleteTask } from '../api/taskCommands.queries'

interface TaskDeleteDialogProps {
  readonly task: TaskResponse
  readonly onClose: () => void
  readonly onDeleted: () => void
}

interface DeleteFailureProps {
  readonly onRetry: () => void
}

function DeleteFailure({ onRetry }: DeleteFailureProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Alert color="red" title={t('tasks.row.deleteError')}>
      <Button variant="default" onClick={onRetry}>
        {t('tasks.retry')}
      </Button>
    </Alert>
  )
}

/** The confirmation of "Usuń": a failed request stays in the dialog with a retry. */
export function TaskDeleteDialog({
  task,
  onClose,
  onDeleted,
}: TaskDeleteDialogProps): ReactElement {
  const { t } = useTranslation()
  const remove = useDeleteTask()
  const [failed, setFailed] = useState(false)

  const confirm = (): void => {
    setFailed(false)
    remove.mutate(task.id, {
      onSuccess: onDeleted,
      onError: () => {
        setFailed(true)
      },
    })
  }

  return (
    <AppDialog
      title={t('tasks.row.deleteTitle', { title: task.title })}
      onClose={onClose}
      icon={IconTrash}
    >
      <Stack gap="md">
        <Text size="sm">{t('tasks.row.deleteText')}</Text>
        {failed ? <DeleteFailure onRetry={confirm} /> : null}
        <DialogFooter>
          <Button variant="default" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button color="red" loading={remove.isPending} onClick={confirm}>
            {t('tasks.row.delete')}
          </Button>
        </DialogFooter>
      </Stack>
    </AppDialog>
  )
}
