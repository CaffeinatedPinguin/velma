import { Link, useNavigate } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { PaymentsRoutePath } from '../model'
import { OccurrenceInspector } from './OccurrenceInspector'
import styles from './occurrences.module.css'

interface OccurrenceScreenProps {
  readonly occurrenceId: string
  readonly timeZone: string
  /** The edit address shows the correction form first. */
  readonly editing: boolean
  /** The month, scope and filters the payment was opened from; closing returns to them. */
  readonly returnSearch?: Record<string, unknown> | undefined
}

/**
 * One payment on its own screen at /payments/occurrences/<id> (and /edit): the
 * same panel as the inspector, under a link back to the month. Close and delete
 * go back to the month; the rest stays on the page.
 */
export function OccurrenceScreen({
  occurrenceId,
  timeZone,
  editing,
  returnSearch = {},
}: OccurrenceScreenProps): ReactElement {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const toMonth = (): void => {
    void navigate({ to: PaymentsRoutePath.MONTH, search: returnSearch })
  }

  return (
    <div className={styles.screen}>
      <Link to={PaymentsRoutePath.MONTH} search={returnSearch} className={styles.backLink}>
        {t('payments.occurrences.actions.back')}
      </Link>
      <div className={styles.screenCard}>
        <OccurrenceInspector
          occurrenceId={occurrenceId}
          timeZone={timeZone}
          editing={editing}
          onEditingChange={(next) => {
            void navigate({
              to: next ? PaymentsRoutePath.OCCURRENCE_EDIT : PaymentsRoutePath.OCCURRENCE,
              params: { occurrenceId },
              search: returnSearch,
            })
          }}
          onClose={toMonth}
          onDeleted={toMonth}
        />
      </div>
    </div>
  )
}
