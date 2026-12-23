import { Alert, Button, Stack, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toApiException } from '../../../shared/api'
import { ErrorCode } from '../../../shared/api/generated/enums'
import type { PaymentServiceResponse } from '../../../shared/api/generated/types'
import { AppDialog, DialogFooter, FieldError } from '../../../shared/ui'
import { useChangeServiceSchedule } from './api/services.queries'
import { errorText } from './dialogErrors'
import { DateField } from './fields'
import { shortDate } from './format'
import { RhythmFields } from './RhythmFields'
import type { Rhythm } from './RhythmFields'
import { toScheduleRequest } from './requests'
import { isSupportedDate } from './validation'

interface ScheduleChangeDialogProps {
  readonly service: PaymentServiceResponse
  readonly today: string
  readonly onClose: () => void
}

/** The date the server allows for the new rhythm, from the 409 `params`; null when it named none. */
function allowedDateOf(error: unknown): string | null {
  const exception = toApiException(error)
  const date = exception.params.allowedDate
  const isRefusal = exception.code === ErrorCode.SCHEDULE_CHANGE_NOT_ALLOWED

  return isRefusal && typeof date === 'string' && isSupportedDate(date) ? date : null
}

interface AllowedDateProps {
  readonly date: string
  readonly today: string
  readonly onUse: () => void
}

function AllowedDate({ date, today, onUse }: AllowedDateProps): ReactElement {
  const { t, i18n } = useTranslation()

  return (
    <Alert
      color="orange"
      role="alert"
      title={t('payments.services.schedule.refusedTitle', {
        date: shortDate(date, i18n.language, today),
      })}
    >
      <Stack gap="xs" align="flex-start">
        <Text size="sm">{t('payments.services.schedule.refusedText')}</Text>
        <Button variant="default" onClick={onUse}>
          {t('payments.services.schedule.useDate')}
        </Button>
      </Stack>
    </Alert>
  )
}

interface ChangeState {
  readonly rhythm: Rhythm
  readonly startsOn: string
  readonly pending: boolean
  /** What the server said last, or null. */
  readonly error: unknown
  readonly setRhythm: (patch: Partial<Rhythm>) => void
  readonly setStartsOn: (date: string) => void
  readonly save: () => void
}

function useScheduleChange(
  service: PaymentServiceResponse,
  today: string,
  onClose: () => void,
): ChangeState {
  const change = useChangeServiceSchedule()
  const [rhythm, setRhythm] = useState<Rhythm>({
    interval: String(service.schedule.interval),
    unit: service.schedule.unit,
    variant: service.schedule.variant,
  })
  const [startsOn, setStartsOn] = useState(service.nextDueDate ?? today)
  const [error, setError] = useState<unknown>(null)

  return {
    rhythm,
    startsOn,
    pending: change.isPending,
    error,
    setRhythm: (patch) => {
      setRhythm({ ...rhythm, ...patch })
    },
    setStartsOn: (date) => {
      setStartsOn(date)
      setError(null)
    },
    save: () => {
      setError(null)
      change.mutate(
        { id: service.id, request: toScheduleRequest(rhythm, startsOn) },
        { onSuccess: onClose, onError: setError },
      )
    },
  }
}

/** The answer to a refused change: the allowed date to use, or the text of another failure. */
function Refusal({
  state,
  today,
}: {
  readonly state: ChangeState
  readonly today: string
}): ReactElement | null {
  const { t } = useTranslation()

  if (state.error === null) {
    return null
  }

  const allowed = allowedDateOf(state.error)

  if (allowed === null) {
    return <FieldError message={errorText(t, state.error)} />
  }

  return (
    <AllowedDate
      date={allowed}
      today={today}
      onUse={() => {
        state.setStartsOn(allowed)
      }}
    />
  )
}

/**
 * "Zmień rytm": the rhythm of an existing service changes only here, from the
 * first period that is not generated yet. A wrong date answers 409 with the date
 * that is allowed, and the dialog offers it.
 */
export function ScheduleChangeDialog({
  service,
  today,
  onClose,
}: ScheduleChangeDialogProps): ReactElement {
  const { t } = useTranslation()
  const state = useScheduleChange(service, today, onClose)

  return (
    <AppDialog title={t('payments.services.schedule.title')} onClose={onClose}>
      <Stack gap="md">
        <RhythmFields rhythm={state.rhythm} onChange={state.setRhythm} />
        <DateField
          label={t('payments.services.schedule.startsOn')}
          description={t('payments.services.schedule.startsOnHint')}
          value={state.startsOn}
          onChange={state.setStartsOn}
        />
        <Refusal state={state} today={today} />
        <DialogFooter>
          <Button variant="default" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button loading={state.pending} onClick={state.save}>
            {t('payments.services.schedule.confirm')}
          </Button>
        </DialogFooter>
      </Stack>
    </AppDialog>
  )
}
