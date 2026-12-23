import { Alert, Button, Stack, Text } from '@mantine/core'
import { IconTrash } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AppDialog, DialogFooter } from '../../../shared/ui'
import { useDeletePaymentMethod } from './api/methods.queries'

interface MethodDeleteDialogProps {
  readonly methodId: string
  readonly name: string
  readonly onClose: () => void
  readonly onDeleted: () => void
}

interface DeleteState {
  readonly failed: boolean
  readonly pending: boolean
  readonly confirm: () => void
}

function useDelete(methodId: string, onDeleted: () => void): DeleteState {
  const remove = useDeletePaymentMethod()
  const [failed, setFailed] = useState(false)

  return {
    failed,
    pending: remove.isPending,
    confirm: () => {
      setFailed(false)
      remove.mutate(methodId, {
        onSuccess: onDeleted,
        onError: () => {
          setFailed(true)
        },
      })
    },
  }
}

/**
 * One confirmation for both outcomes: the server removes an unused method and
 * retires one that has history or is a default (both answer 204), and the list
 * does not say which of the two applies.
 */
export function MethodDeleteDialog(props: MethodDeleteDialogProps): ReactElement {
  const { t } = useTranslation()
  const state = useDelete(props.methodId, props.onDeleted)
  const title = t('payments.methods.delete.title', { name: props.name })

  return (
    <AppDialog title={title} onClose={props.onClose} icon={IconTrash}>
      <Stack gap="md">
        <Text size="sm">{t('payments.methods.delete.text')}</Text>
        {state.failed ? (
          <Alert color="red" role="alert">
            {t('payments.methods.delete.error')}
          </Alert>
        ) : null}
        <DialogFooter>
          <Button variant="default" onClick={props.onClose}>
            {t('common.cancel')}
          </Button>
          <Button color="red" loading={state.pending} onClick={state.confirm}>
            {t('payments.methods.delete.confirm')}
          </Button>
        </DialogFooter>
      </Stack>
    </AppDialog>
  )
}
