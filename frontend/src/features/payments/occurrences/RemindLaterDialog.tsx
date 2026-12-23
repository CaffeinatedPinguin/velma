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
  readonly occurrence: PaymentOccurrence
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

/**
 * "Przypomnij później": a date that is not before today of the person. The
 * session and the details menu share it; a saved date is shown in the details.
 */
export function RemindLaterDialog(props: RemindLaterDialogProps): ReactElement {
  const { t } = useTranslation()
  const today = useBusinessDate(props.timeZone)
  const start =
    props.occurrence.reminderDate ?? dayjs.utc(today).add(NEXT_DAY, 'day').format(DATE_FORMAT)
  const [date, setDate] = useState(start)
  const [tried, setTried] = useState(false)
  const remind = useSetReminder()
  const rule = dateRule(date, today)
  const submit = (): void => {
    if (rule !== null) {
      setTried(true)
      return
    }
    remind.mutate({ id: props.occurrence.id, date }, { onSuccess: props.onSet })
  }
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
          submit()
        }}
      >
        <Stack gap="md">
          <TextInput
            type="date"
            label={t('payments.settle.remind.date')}
            description={props.occurrence.title}
            value={date}
            min={today}
            error={tried && rule !== null ? t(`payments.settle.remind.${rule}`) : undefined}
            styles={{ input: { minHeight: TOUCH_TARGET_REM } }}
            onChange={(event) => {
              setDate(event.currentTarget.value)
            }}
          />
          {remind.isError ? (
            <Alert color="red" role="alert">
              {t('payments.settle.remind.failed')}
            </Alert>
          ) : null}
          <DialogFooter>
            <Button variant="default" onClick={props.onClose}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={remind.isPending}>
              {t('payments.settle.remind.submit')}
            </Button>
          </DialogFooter>
        </Stack>
      </form>
    </AppDialog>
  )
}
