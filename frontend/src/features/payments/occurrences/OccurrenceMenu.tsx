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
  readonly occurrence: PaymentOccurrence
  readonly busy: boolean
  readonly onSkip: () => void
  readonly onReopen: () => void
  readonly onDelete: () => void
  /** Opens the "remind me later" dialog: sets or changes the reminder date. */
  readonly onRemind: () => void
  readonly onCancelReminder: () => void
}

/**
 * The "···" menu: skip and the reminder (set, change, cancel) of an open payment, reopen of a
 * settled or skipped one, delete of a one-off payment.
 */
export function OccurrenceMenu({
  occurrence,
  busy,
  onSkip,
  onReopen,
  onDelete,
  onRemind,
  onCancelReminder,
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
          label={t('payments.occurrences.actions.menu')}
          disabled={busy}
        >
          <IconDots size="1rem" aria-hidden />
        </TooltipActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        {isOpen(occurrence) ? (
          <Menu.Item onClick={onSkip}>{t('payments.occurrences.actions.skip')}</Menu.Item>
        ) : null}
        {isOpen(occurrence) ? (
          <Menu.Item onClick={onRemind}>
            {t(
              !isSet(occurrence.reminderDate)
                ? 'payments.occurrences.actions.remind'
                : 'payments.occurrences.actions.changeReminder',
            )}
          </Menu.Item>
        ) : null}
        {isOpen(occurrence) && isSet(occurrence.reminderDate) ? (
          <Menu.Item onClick={onCancelReminder}>
            {t('payments.occurrences.actions.cancelReminder')}
          </Menu.Item>
        ) : null}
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
