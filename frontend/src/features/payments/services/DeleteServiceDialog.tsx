import { Button, Stack, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toApiException } from '../../../shared/api'
import { ErrorCode } from '../../../shared/api/generated/enums'
import type { PaymentServiceResponse } from '../../../shared/api/generated/types'
import { AppDialog, DialogFooter, FieldError } from '../../../shared/ui'
import { useDeletePaymentService } from './api/services.queries'
import { errorText } from './dialogErrors'

interface DeleteServiceDialogProps {
  readonly service: PaymentServiceResponse
  readonly onClose: () => void
  readonly onDeleted: () => void
}

function BlockedDialog({ onClose }: { readonly onClose: () => void }): ReactElement {
  const { t } = useTranslation()

  return (
    <AppDialog title={t('payments.services.delete.blockedTitle')} onClose={onClose}>
      <Stack gap="md">
        <Text size="sm">{t('payments.error.payment_service_has_renewal')}</Text>
        <Text size="sm">{t('payments.services.delete.blockedHint')}</Text>
        <DialogFooter>
          <Button onClick={onClose}>{t('payments.services.delete.understood')}</Button>
        </DialogFooter>
      </Stack>
    </AppDialog>
  )
}

function ConfirmDialog({
  service,
  error,
  pending,
  onClose,
  onConfirm,
}: {
  readonly service: PaymentServiceResponse
  readonly error: string | null
  readonly pending: boolean
  readonly onClose: () => void
  readonly onConfirm: () => void
}): ReactElement {
  const { t } = useTranslation()

  return (
    <AppDialog
      title={t('payments.services.delete.title', { title: service.title })}
      onClose={onClose}
    >
      <Stack gap="md">
        <Text size="sm">{t('payments.services.delete.text')}</Text>
        {error === null ? null : <FieldError message={error} />}
        <DialogFooter>
          <Button variant="default" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button color="red" loading={pending} onClick={onConfirm}>
            {t('payments.services.delete.confirm')}
          </Button>
        </DialogFooter>
      </Stack>
    </AppDialog>
  )
}

/** "Usuń usługę": asks once; a service with a newer renewal cannot be deleted and says why. */
export function DeleteServiceDialog({
  service,
  onClose,
  onDeleted,
}: DeleteServiceDialogProps): ReactElement {
  const { t } = useTranslation()
  const remove = useDeletePaymentService()
  const [error, setError] = useState<string | null>(null)
  const blocked =
    remove.error !== null &&
    toApiException(remove.error).code === ErrorCode.PAYMENT_SERVICE_HAS_RENEWAL

  if (blocked) {
    return <BlockedDialog onClose={onClose} />
  }

  return (
    <ConfirmDialog
      service={service}
      error={error}
      pending={remove.isPending}
      onClose={onClose}
      onConfirm={() => {
        remove.mutate(service.id, {
          onSuccess: onDeleted,
          onError: (failure) => {
            setError(errorText(t, failure))
          },
        })
      }}
    />
  )
}
