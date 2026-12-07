import { Alert, Button, Stack, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskListResponse } from '../../../shared/api/generated/types'
import { AppDialog } from '../../../shared/ui'
import styles from '../tasks.module.css'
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
    <AppDialog title={t('tasks.list.deleteTitle', { name: list.name })} onClose={onClose}>
      <Stack gap="md">
        <Text size="sm">{t('tasks.list.deleteText')}</Text>
        {model.error === null ? null : <Alert color="red">{model.error}</Alert>}
        <div className={styles.footer}>
          <Button variant="default" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button color="red" loading={model.pending} onClick={model.confirm}>
            {t('tasks.deleteList')}
          </Button>
        </div>
      </Stack>
    </AppDialog>
  )
}
