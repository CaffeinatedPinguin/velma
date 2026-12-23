import type { ReactElement } from 'react'
import { useDisclosure } from '@mantine/hooks'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentMonthRowBody } from '../../../shared/api/generated/types'
import { DeleteOccurrenceDialog } from '../occurrences/DeleteOccurrenceDialog'
import { OccurrenceMenu } from '../occurrences/OccurrenceMenu'
import { RemindLaterDialog } from '../occurrences/RemindLaterDialog'
import { Notice, useOccurrenceActions } from '../occurrences/useOccurrenceActions'

function useNotice(notice: Notice, onNotice: (notice: Notice | null) => void): void {
  useEffect(() => {
    if (notice !== Notice.NONE) {
      onNotice(notice)
    }
  }, [notice, onNotice])
}

interface RowMenuProps {
  readonly row: PaymentMonthRowBody
  readonly timeZone: string
  /** Tells the table what went wrong, or null when the next action starts. */
  readonly onNotice: (notice: Notice | null) => void
}

type Disclosure = ReturnType<typeof useDisclosure>

interface RowDialogsProps extends Pick<RowMenuProps, 'row' | 'timeZone'> {
  readonly deleting: Disclosure
  readonly reminding: Disclosure
}

function RowDialogs({ row, timeZone, ...dialogs }: RowDialogsProps): ReactElement {
  const [deleting, remove] = dialogs.deleting
  const [reminding, remind] = dialogs.reminding

  return (
    <>
      {deleting ? (
        <DeleteOccurrenceDialog
          occurrenceId={row.id}
          onClose={remove.close}
          onDeleted={remove.close}
        />
      ) : null}
      {reminding ? (
        <RemindLaterDialog
          occurrence={row}
          timeZone={timeZone}
          onClose={remind.close}
          onSet={remind.close}
        />
      ) : null}
    </>
  )
}

/**
 * The "Akcje" menu of a row: the menu and the actions of the occurrences area.
 * The row carries all they need, so no occurrence is loaded and the inspector
 * stays as it is; the lists refresh through the payments query key.
 */
export function RowMenu({ row, timeZone, onNotice }: RowMenuProps): ReactElement {
  const { t } = useTranslation()
  const actions = useOccurrenceActions(row)
  const deleting = useDisclosure(false)
  const reminding = useDisclosure(false)

  useNotice(actions.notice, onNotice)
  const run = (action: () => void) => (): void => {
    onNotice(null)
    action()
  }

  return (
    <>
      <OccurrenceMenu
        occurrence={row}
        label={`${t('payments.dashboard.row.actions')}: ${row.title}`}
        busy={actions.busy}
        onSkip={run(actions.skip)}
        onReopen={run(actions.reopen)}
        onDelete={deleting[1].open}
        reminder={{
          date: row.reminderDate,
          onRemind: reminding[1].open,
          onCancel: run(actions.cancelReminder),
        }}
      />
      <RowDialogs row={row} timeZone={timeZone} deleting={deleting} reminding={reminding} />
    </>
  )
}
