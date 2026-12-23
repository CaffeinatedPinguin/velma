import { Menu } from '@mantine/core'
import { IconDots } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TooltipActionIcon, TOUCH_TARGET_REM } from '../../../shared/ui'
import { OccurrenceOrigin } from '../../../shared/api/generated/enums'
import { isClosed, isOpen } from './state'
import type { PaymentOccurrence } from './state'
import { isSet } from './util'

interface ReminderActions {
  /** The date set now, if any: it decides between "set" and "change" with "cancel". */
  readonly date: string | null | undefined
  /** Opens the "remind me later" dialog. */
  readonly onRemind: () => void
  readonly onCancel: () => void
}

interface OccurrenceMenuProps {
  /** Only the state and the origin decide which items show. */
  readonly occurrence: Pick<PaymentOccurrence, 'status' | 'origin'>
  /** The accessible name of the button; a list of rows names the payment. */
  readonly label?: string | undefined
  readonly busy: boolean
  readonly onSkip: () => void
  readonly onReopen: () => void
  readonly onDelete: () => void
  /** Left out where the reminder date is not known, as in the rows of a month. */
  readonly reminder?: ReminderActions | undefined
}

/** Set the reminder, or change and cancel the one that is set. */
function ReminderItems({ date, onRemind, onCancel }: ReminderActions): ReactElement {
  const { t } = useTranslation()
  const hasReminder = isSet(date)
  return (
    <>
      <Menu.Item onClick={onRemind}>
        {t(
          hasReminder
            ? 'payments.occurrences.actions.changeReminder'
            : 'payments.occurrences.actions.remind',
        )}
      </Menu.Item>
      {hasReminder ? (
        <Menu.Item onClick={onCancel}>{t('payments.occurrences.actions.cancelReminder')}</Menu.Item>
      ) : null}
    </>
  )
}

function OpenItems(props: Pick<OccurrenceMenuProps, 'onSkip' | 'reminder'>): ReactElement {
  const { t } = useTranslation()
  return (
    <>
      <Menu.Item onClick={props.onSkip}>{t('payments.occurrences.actions.skip')}</Menu.Item>
      {props.reminder === undefined ? null : <ReminderItems {...props.reminder} />}
    </>
  )
}

/**
 * The "···" menu: skip and the reminder (set, change, cancel) of an open payment, reopen of a
 * settled or skipped one, delete of a one-off payment.
 */
export function OccurrenceMenu({
  occurrence,
  label,
  busy,
  onSkip,
  onReopen,
  onDelete,
  reminder,
}: OccurrenceMenuProps): ReactElement {
  const { t } = useTranslation()
  const oneOff = occurrence.origin === OccurrenceOrigin.ONE_OFF
  return (
    <Menu position="bottom-end" withinPortal>
      <Menu.Target>
        <TooltipActionIcon
          variant="subtle"
          color="gray"
          size={TOUCH_TARGET_REM}
          label={label ?? t('payments.occurrences.actions.menu')}
          disabled={busy}
        >
          <IconDots size="1rem" aria-hidden />
        </TooltipActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        {isOpen(occurrence) ? <OpenItems onSkip={onSkip} reminder={reminder} /> : null}
        {isClosed(occurrence) ? (
          <Menu.Item onClick={onReopen}>{t('payments.occurrences.actions.reopen')}</Menu.Item>
        ) : null}
        {oneOff ? (
          <Menu.Item color="red" onClick={onDelete}>
            {t('payments.occurrences.actions.delete')}
          </Menu.Item>
        ) : null}
      </Menu.Dropdown>
    </Menu>
  )
}
