import { Button, Stack, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toApiException } from '../../../shared/api'
import { ErrorCode } from '../../../shared/api/generated/enums'
import type { PaymentServiceResponse } from '../../../shared/api/generated/types'
import { AppDialog, DialogFooter, FieldError } from '../../../shared/ui'
import { useRenewPaymentService } from './api/services.queries'
import { errorText } from './dialogErrors'
import { DateField } from './fields'
import { hasRetiredMethod, renewalDraft } from './model'
import { toNewRequest } from './requests'
import { isSupportedDate } from './validation'

interface RenewDialogProps {
  readonly service: PaymentServiceResponse
  readonly today: string
  readonly onClose: () => void
  /** The new service that was created; the old one ends on its first due date. */
  readonly onRenewed: (renewed: PaymentServiceResponse) => void
}

interface RenewState {
  readonly pending: boolean
  readonly error: string | null
  /** The server said the service was renewed already: a second renewal is not possible. */
  readonly alreadyRenewed: boolean
  readonly clearError: () => void
  readonly renew: (date: string) => void
}

function useRenew(
  service: PaymentServiceResponse,
  onRenewed: RenewDialogProps['onRenewed'],
): RenewState {
  const { t } = useTranslation()
  const mutation = useRenewPaymentService()
  const [error, setError] = useState<string | null>(null)

  return {
    pending: mutation.isPending,
    error,
    alreadyRenewed:
      mutation.error !== null &&
      toApiException(mutation.error).code === ErrorCode.PAYMENT_SERVICE_ALREADY_RENEWED,
    clearError: () => {
      setError(null)
    },
    renew: (date) => {
      if (!isSupportedDate(date)) {
        setError(t('payments.services.validation.date'))

        return
      }

      mutation.mutate(
        { id: service.id, request: toNewRequest(renewalDraft(service, date)) },
        {
          onSuccess: onRenewed,
          onError: (failure) => {
            setError(errorText(t, failure))
          },
        },
      )
    },
  }
}

function RenewIntro({ service }: { readonly service: PaymentServiceResponse }): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      <Text size="sm">{t('payments.services.renew.text')}</Text>
      {hasRetiredMethod(service) ? (
        <Text size="sm" role="note">
          {t('payments.services.renew.methodDropped', { name: service.method?.name })}
        </Text>
      ) : null}
    </>
  )
}

/** "Odnów usługę": a new service prefilled from the old one, starting on the date given here. */
export function RenewDialog({
  service,
  today,
  onClose,
  onRenewed,
}: RenewDialogProps): ReactElement {
  const { t } = useTranslation()
  const renewal = useRenew(service, onRenewed)
  const [date, setDate] = useState(service.nextDueDate ?? today)

  return (
    <AppDialog title={t('payments.services.renew.title')} onClose={onClose}>
      <Stack gap="md">
        <RenewIntro service={service} />
        <DateField
          label={t('payments.services.renew.field')}
          value={date}
          onChange={(value) => {
            setDate(value)
            renewal.clearError()
          }}
        />
        {renewal.error === null ? null : <FieldError message={renewal.error} />}
        <DialogFooter>
          <Button variant="default" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            loading={renewal.pending}
            disabled={renewal.alreadyRenewed}
            onClick={() => {
              renewal.renew(date)
            }}
          >
            {t('payments.services.renew.confirm')}
          </Button>
        </DialogFooter>
      </Stack>
    </AppDialog>
  )
}
