import { Alert, Button, Stack, Text } from '@mantine/core'
import { IconTrash } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskListResponse } from '../../../shared/api/generated/types'
import { AppDialog, DialogFooter } from '../../../shared/ui'
import { useTaskListDelete } from './useTaskListDelete'

interface TaskListDeleteDialogProps {
  readonly list: TaskListResponse
  readonly onClose: () => void
  readonly onDeleted: () => void
  readonly onMissing: () => void
}

export function TaskListDeleteDialog({
  list,
  onClose,
  onDeleted,
  onMissing,
}: TaskListDeleteDialogProps): ReactElement {
  const { t } = useTranslation()
  const model = useTaskListDelete(list, onDeleted, onMissing)

  return (
    <AppDialog
      title={t('tasks.list.deleteTitle', { name: list.name })}
      onClose={onClose}
      icon={IconTrash}
    >
      <Stack gap="md">
        <Text size="sm">{t('tasks.list.deleteText')}</Text>
        {model.error === null ? null : <Alert color="red">{model.error}</Alert>}
        <DialogFooter>
          <Button variant="default" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button color="red" loading={model.pending} onClick={model.confirm}>
            {t('tasks.deleteList')}
          </Button>
        </DialogFooter>
      </Stack>
    </AppDialog>
  )
}
