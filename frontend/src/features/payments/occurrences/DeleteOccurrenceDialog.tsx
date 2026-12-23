import { Alert, Button, Stack, Text } from '@mantine/core'
import { IconTrash } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AppDialog, DialogFooter } from '../../../shared/ui'
import { useDeleteOccurrence } from './api/occurrences.queries'

interface DeleteOccurrenceDialogProps {
  readonly occurrenceId: string
  readonly onClose: () => void
  readonly onDeleted: () => void
}

/** Deleting a one-off payment; its attachments go with it. */
export function DeleteOccurrenceDialog(props: DeleteOccurrenceDialogProps): ReactElement {
  const { t } = useTranslation()
  const remove = useDeleteOccurrence()
  const [failed, setFailed] = useState(false)
  const confirm = (): void => {
    setFailed(false)
    remove.mutate(props.occurrenceId, {
      onSuccess: props.onDeleted,
      onError: () => {
        setFailed(true)
      },
    })
  }

  return (
    <AppDialog
      title={t('payments.occurrences.delete.title')}
      onClose={props.onClose}
      icon={IconTrash}
    >
      <Stack gap="md">
        <Text size="sm">{t('payments.occurrences.delete.text')}</Text>
        {failed ? (
          <Alert color="red" role="alert">
            {t('payments.occurrences.delete.error')}
          </Alert>
        ) : null}
        <DialogFooter>
          <Button variant="default" onClick={props.onClose}>
            {t('common.cancel')}
          </Button>
          <Button color="red" loading={remove.isPending} onClick={confirm}>
            {t('payments.occurrences.delete.confirm')}
          </Button>
        </DialogFooter>
      </Stack>
    </AppDialog>
  )
}
