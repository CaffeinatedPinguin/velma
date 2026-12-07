import { Alert, Button, Stack, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { KanbanColumnResponse } from '../../../shared/api/generated/types'
import { AppDialog } from '../../../shared/ui'
import styles from '../tasks.module.css'
import { useDeleteKanbanColumn } from './api/kanban.queries'

interface KanbanDeleteColumnDialogProps {
  readonly listId: string
  readonly column: KanbanColumnResponse
  readonly onClose: () => void
}

/** The confirmation names the destination of the column's tasks. */
export function KanbanDeleteColumnDialog({
  listId,
  column,
  onClose,
}: KanbanDeleteColumnDialogProps): ReactElement {
  const { t } = useTranslation()
  const remove = useDeleteKanbanColumn(listId)
  const [failed, setFailed] = useState(false)

  const confirm = (): void => {
    remove.mutate(column.id, {
      onSuccess: onClose,
      onError: () => {
        setFailed(true)
      },
    })
  }

  return (
    <AppDialog title={t('tasks.kanban.deleteColumnTitle', { name: column.name })} onClose={onClose}>
      <Stack gap="md">
        <Text size="sm">{t('tasks.kanban.deleteColumnText')}</Text>
        {failed ? <Alert color="red">{t('tasks.kanban.deleteColumnError')}</Alert> : null}
        <div className={styles.footer}>
          <Button variant="default" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button color="red" loading={remove.isPending} onClick={confirm}>
            {t('tasks.kanban.deleteColumn')}
          </Button>
        </div>
      </Stack>
    </AppDialog>
  )
}
