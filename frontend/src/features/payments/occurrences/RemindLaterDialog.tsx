import { Alert, Button, Stack, TextInput } from '@mantine/core'
import { IconBellRinging } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useBusinessDate } from '../../../shared/date'
import { dayjs } from '../../../shared/date/dayjs'
import { AppDialog, DialogFooter, TOUCH_TARGET_REM } from '../../../shared/ui'
import { useSetReminder } from './api/occurrences.queries'
import type { PaymentOccurrence } from './state'

interface RemindLaterDialogProps {
  readonly occurrence: Pick<PaymentOccurrence, 'id' | 'title' | 'reminderDate'>
  readonly timeZone: string
  readonly onClose: () => void
  /** The reminder was saved. */
  readonly onSet: (occurrence: PaymentOccurrence) => void
}

const NEXT_DAY = 1
const DATE_FORMAT = 'YYYY-MM-DD'

function dateRule(date: string, today: string): string | null {
  if (date === '') {
    return 'required'
  }

  return date < today ? 'past' : null
}

function useReminderDraft(props: RemindLaterDialogProps): {
  today: string
  date: string
  setDate: (date: string) => void
  error: string | undefined
  submit: () => void
  remind: ReturnType<typeof useSetReminder>
} {
  const today = useBusinessDate(props.timeZone)
  const start =
    props.occurrence.reminderDate ?? dayjs.utc(today).add(NEXT_DAY, 'day').format(DATE_FORMAT)
  const [date, setDate] = useState(start)
  const [tried, setTried] = useState(false)
  const remind = useSetReminder()
  const rule = dateRule(date, today)

  return {
    today,
    date,
    setDate,
    remind,
    error: tried && rule !== null ? rule : undefined,
    submit: () => {
      if (rule !== null) {
        setTried(true)

        return
      }

      remind.mutate({ id: props.occurrence.id, date }, { onSuccess: props.onSet })
    },
  }
}

function ReminderFailed(): ReactElement {
  const { t } = useTranslation()

  return (
    <Alert color="red" role="alert">
      {t('payments.settle.remind.failed')}
    </Alert>
  )
}

function ReminderFooter(props: {
  readonly pending: boolean
  readonly onClose: () => void
}): ReactElement {
  const { t } = useTranslation()

  return (
    <DialogFooter>
      <Button variant="default" onClick={props.onClose}>
        {t('common.cancel')}
      </Button>
      <Button type="submit" loading={props.pending}>
        {t('payments.settle.remind.submit')}
      </Button>
    </DialogFooter>
  )
}

/**
 * "Przypomnij później": a date that is not before today of the person. The
 * session and the details menu share it; a saved date is shown in the details.
 */
export function RemindLaterDialog(props: RemindLaterDialogProps): ReactElement {
  const { t } = useTranslation()
  const draft = useReminderDraft(props)

  return (
    <AppDialog
      title={t('payments.settle.remind.title')}
      onClose={props.onClose}
      icon={IconBellRinging}
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          draft.submit()
        }}
      >
        <Stack gap="md">
          <TextInput
            type="date"
            label={t('payments.settle.remind.date')}
            description={props.occurrence.title}
            value={draft.date}
            min={draft.today}
            error={
              draft.error === undefined ? undefined : t(`payments.settle.remind.${draft.error}`)
            }
            styles={{ input: { minHeight: TOUCH_TARGET_REM } }}
            onChange={(event) => {
              draft.setDate(event.currentTarget.value)
            }}
          />
          {draft.remind.isError ? <ReminderFailed /> : null}
          <ReminderFooter pending={draft.remind.isPending} onClose={props.onClose} />
        </Stack>
      </form>
    </AppDialog>
  )
}
