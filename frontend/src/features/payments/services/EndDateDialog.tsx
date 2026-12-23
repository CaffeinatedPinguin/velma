import { Button, Stack, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentServiceResponse } from '../../../shared/api/generated/types'
import { AppDialog, DialogFooter, FieldError } from '../../../shared/ui'
import { useUpdatePaymentService } from './api/services.queries'
import { errorText } from './dialogErrors'
import { DateField } from './fields'
import { draftFromService, EndDialogKind } from './model'
import { toReplaceRequest } from './requests'
import { isSupportedDate } from './validation'

interface EndDateDialogProps {
  readonly service: PaymentServiceResponse
  readonly kind: EndDialogKind
  readonly today: string
  readonly onClose: () => void
}

interface EndSave {
  readonly pending: boolean
  readonly error: string | null
  readonly clearError: () => void
  readonly save: (date: string) => void
}

/** Saves the service with the end date (and the renewal off when cancelling), the rest as it is. */
function useEndSave({ service, kind, onClose }: Omit<EndDateDialogProps, 'today'>): EndSave {
  const { t } = useTranslation()
  const update = useUpdatePaymentService()
  const [error, setError] = useState<string | null>(null)

  return {
    pending: update.isPending,
    error,
    clearError: () => {
      setError(null)
    },
    save: (date) => {
      if (!isSupportedDate(date)) {
        setError(t('payments.services.validation.endDateRequired'))

        return
      }

      const draft = { ...draftFromService(service), endDate: date }
      const request = toReplaceRequest(
        kind === EndDialogKind.CANCEL_RENEWAL ? { ...draft, autoRenew: false } : draft,
      )

      update.mutate(
        { id: service.id, request },
        {
          onSuccess: onClose,
          onError: (failure) => {
            setError(errorText(t, failure))
          },
        },
      )
    },
  }
}

/** "Zakończ usługę" and "Anuluj odnowienie": one date, saved with the other fields as they are. */
export function EndDateDialog({ service, kind, today, onClose }: EndDateDialogProps): ReactElement {
  const { t } = useTranslation()
  const end = useEndSave({ service, kind, onClose })
  const [date, setDate] = useState(service.endDate ?? today)

  return (
    <AppDialog title={t(`payments.services.${kind}.title`)} onClose={onClose}>
      <Stack gap="md">
        {kind === EndDialogKind.END ? (
          <Text size="sm">{t('payments.services.end.text')}</Text>
        ) : null}
        <DateField
          label={t(`payments.services.${kind}.field`)}
          value={date}
          onChange={(value) => {
            setDate(value)
            end.clearError()
          }}
        />
        {end.error === null ? null : <FieldError message={end.error} />}
        <DialogFooter>
          <Button variant="default" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            loading={end.pending}
            onClick={() => {
              end.save(date)
            }}
          >
            {t(`payments.services.${kind}.confirm`)}
          </Button>
        </DialogFooter>
      </Stack>
    </AppDialog>
  )
}
