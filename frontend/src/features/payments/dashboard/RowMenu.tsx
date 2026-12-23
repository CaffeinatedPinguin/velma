import type { ReactElement } from 'react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentMonthRowBody } from '../../../shared/api/generated/types'
import { DeleteOccurrenceDialog } from '../occurrences/DeleteOccurrenceDialog'
import { OccurrenceMenu } from '../occurrences/OccurrenceMenu'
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
  /** Tells the table what went wrong, or null when the next action starts. */
  readonly onNotice: (notice: Notice | null) => void
}

/**
 * The "Akcje" menu of a row: the menu and the actions of the occurrences area.
 * Skip, reopen and delete need only the id, so no occurrence is loaded and the
 * inspector stays as it is; the lists refresh through the payments query key.
 */
export function RowMenu({ row, onNotice }: RowMenuProps): ReactElement {
  const { t } = useTranslation()
  const actions = useOccurrenceActions(row)
  const [deleting, setDeleting] = useState(false)
  useNotice(actions.notice, onNotice)
  const run = (action: () => void) => (): void => {
    onNotice(null)
    action()
  }
  const stop = (): void => {
    setDeleting(false)
  }
  return (
    <>
      <OccurrenceMenu
        occurrence={row}
        label={`${t('payments.dashboard.row.actions')}: ${row.title}`}
        busy={actions.busy}
        onSkip={run(actions.skip)}
        onReopen={run(actions.reopen)}
        onDelete={() => {
          setDeleting(true)
        }}
      />
      {deleting ? (
        <DeleteOccurrenceDialog occurrenceId={row.id} onClose={stop} onDeleted={stop} />
      ) : null}
    </>
  )
}
