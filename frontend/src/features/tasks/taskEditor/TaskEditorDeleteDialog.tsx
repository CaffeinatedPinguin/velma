import { Alert, Button, Stack, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { AppDialog } from '../../../shared/ui'
import styles from './taskEditor.module.css'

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
    <AppDialog title={title} onClose={onClose}>
      <Stack gap="md">
        <Text size="sm">{t('tasks.editor.deleteText')}</Text>
        {error === null ? null : <Alert color="red">{error}</Alert>}
        <div className={styles.footerActions}>
          <Button variant="default" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button color="red" loading={pending} onClick={onConfirm}>
            {t('tasks.editor.delete')}
          </Button>
        </div>
      </Stack>
    </AppDialog>
  )
}
