import { Menu } from '@mantine/core'
import { IconDots } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TooltipActionIcon, TOUCH_TARGET_REM } from '../../../shared/ui'
import { OccurrenceOrigin } from '../../../shared/api/generated/enums'
import { isClosed, isOpen } from './state'
import type { PaymentOccurrence } from './state'
import { isSet } from './util'

interface OccurrenceMenuProps {
  /** Only the state and the origin decide which items show. */
  readonly occurrence: Pick<PaymentOccurrence, 'status' | 'origin'>
  /** The accessible name of the button; a list of rows names the payment. */
  readonly label?: string | undefined
  readonly busy: boolean
  readonly onSkip: () => void
  readonly onReopen: () => void
  readonly onDelete: () => void
  /** Opens the "remind me later" dialog: sets or changes the reminder date. */
  readonly onRemind: () => void
  readonly onCancelReminder: () => void
}

interface OpenActions {
  readonly onSkip: () => void
  readonly onRemind: () => void
  readonly onCancelReminder: () => void
}

/** The items of an open payment: skip and the reminder (set, change, cancel). */
function OpenItems(props: {
  readonly occurrence: PaymentOccurrence
  readonly actions: OpenActions
}): ReactElement {
  const { t } = useTranslation()
  const hasReminder = isSet(props.occurrence.reminderDate)
  return (
    <>
      <Menu.Item onClick={props.actions.onSkip}>{t('payments.occurrences.actions.skip')}</Menu.Item>
      <Menu.Item onClick={props.actions.onRemind}>
        {t(
          hasReminder
            ? 'payments.occurrences.actions.changeReminder'
            : 'payments.occurrences.actions.remind',
        )}
      </Menu.Item>
      {hasReminder ? (
        <Menu.Item onClick={props.actions.onCancelReminder}>
          {t('payments.occurrences.actions.cancelReminder')}
        </Menu.Item>
      ) : null}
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
  onReopen,
  onDelete,
  ...actions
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
        {isOpen(occurrence) ? <OpenItems occurrence={occurrence} actions={actions} /> : null}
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
