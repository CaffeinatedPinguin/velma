import { Menu } from '@mantine/core'
import { IconDots } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TooltipActionIcon, TOUCH_TARGET_REM } from '../../../shared/ui'
import { OccurrenceOrigin } from '../../../shared/api/generated/enums'
import { ReminderMenuSlot } from './slots'
import { isClosed, isOpen } from './state'
import type { PaymentOccurrence } from './state'

interface OccurrenceMenuProps {
  /** Only the state and the origin decide which items show. */
  readonly occurrence: Pick<PaymentOccurrence, 'status' | 'origin'>
  /** The accessible name of the button; a list of rows names the payment. */
  readonly label?: string | undefined
  readonly busy: boolean
  readonly onSkip: () => void
  readonly onReopen: () => void
  readonly onDelete: () => void
}

/**
 * The "···" menu: skip (and the reminder, later) of an open payment, reopen of a
 * settled or skipped one, delete of a one-off payment.
 */
export function OccurrenceMenu({
  occurrence,
  label,
  busy,
  onSkip,
  onReopen,
  onDelete,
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
        {isOpen(occurrence) ? (
          <Menu.Item onClick={onSkip}>{t('payments.occurrences.actions.skip')}</Menu.Item>
        ) : null}
        {isOpen(occurrence) ? <ReminderMenuSlot /> : null}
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
