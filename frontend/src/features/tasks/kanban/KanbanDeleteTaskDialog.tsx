import { Alert, Button, Stack, Text } from '@mantine/core'
import { IconTrash } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { AppDialog, DialogFooter } from '../../../shared/ui'
import { useDeleteKanbanCard } from './api/kanban.queries'

interface KanbanDeleteTaskDialogProps {
  readonly task: TaskResponse
  readonly onClose: () => void
}

export function KanbanDeleteTaskDialog({
  task,
  onClose,
}: KanbanDeleteTaskDialogProps): ReactElement {
  const { t } = useTranslation()
  const remove = useDeleteKanbanCard()
  const [failed, setFailed] = useState(false)

  const confirm = (): void => {
    remove.mutate(task.id, {
      onSuccess: onClose,
      onError: () => {
        setFailed(true)
      },
    })
  }

  return (
    <AppDialog
      title={t('tasks.kanban.deleteTaskTitle', { title: task.title })}
      onClose={onClose}
      icon={IconTrash}
    >
      <Stack gap="md">
        <Text size="sm">{t('tasks.kanban.deleteTaskText')}</Text>
        {failed ? <Alert color="red">{t('tasks.kanban.deleteTaskError')}</Alert> : null}
        <DialogFooter>
          <Button variant="default" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button color="red" loading={remove.isPending} onClick={confirm}>
            {t('tasks.kanban.deleteTask')}
          </Button>
        </DialogFooter>
      </Stack>
    </AppDialog>
  )
}
