import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentMonthRowBody } from '../../../shared/api/generated/types'
import { DeleteOccurrenceDialog } from '../occurrences/DeleteOccurrenceDialog'
import { OccurrenceMenu } from '../occurrences/OccurrenceMenu'
import { useOccurrenceActions } from '../occurrences/useOccurrenceActions'

/**
 * The "Akcje" menu of a row: the menu and the actions of the occurrences area.
 * Skip, reopen and delete need only the id, so no occurrence is loaded and the
 * inspector stays as it is; the lists refresh through the payments query key.
 */
export function RowMenu({ row }: { readonly row: PaymentMonthRowBody }): ReactElement {
  const { t } = useTranslation()
  const actions = useOccurrenceActions(row)
  const [deleting, setDeleting] = useState(false)
  return (
    <>
      <OccurrenceMenu
        occurrence={row}
        label={`${t('payments.dashboard.row.actions')}: ${row.title}`}
        busy={actions.busy}
        onSkip={actions.skip}
        onReopen={actions.reopen}
        onDelete={() => {
          setDeleting(true)
        }}
      />
      {deleting ? (
        <DeleteOccurrenceDialog
          occurrenceId={row.id}
          onClose={() => {
            setDeleting(false)
          }}
          onDeleted={() => {
            setDeleting(false)
          }}
        />
      ) : null}
    </>
  )
}
