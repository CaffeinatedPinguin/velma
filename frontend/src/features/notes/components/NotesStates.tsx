import { Alert, Button, Skeleton } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '../../../shared/ui'
import styles from '../notes.module.css'

const SKELETON_ROW_COUNT = 5
const SKELETON_ROWS = Array.from({ length: SKELETON_ROW_COUNT }, (_value, index) => index)

export function NotesLoading(): ReactElement {
  return (
    <ul className={styles.rows}>
      {SKELETON_ROWS.map((row) => (
        <li key={row} className={styles.row}>
          <div className={styles.rowBody}>
            <Skeleton height="1rem" width="60%" />
          </div>
        </li>
      ))}
    </ul>
  )
}

interface NotesLoadErrorProps {
  readonly onRetry: () => void
}

export function NotesLoadError({ onRetry }: NotesLoadErrorProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Alert color="red" title={t('notes.list.loadError')}>
      <Button variant="default" onClick={onRetry}>
        {t('notes.list.retry')}
      </Button>
    </Alert>
  )
}

interface NotesEmptyProps {
  readonly archived: boolean
  readonly filtered: boolean
  readonly onShowAll: () => void
}

export function NotesEmpty({ archived, filtered, onShowAll }: NotesEmptyProps): ReactElement {
  const { t } = useTranslation()

  if (archived) {
    return <EmptyState title={t('notes.list.emptyArchived')} />
  }

  if (filtered) {
    return (
      <EmptyState title={t('notes.list.emptyFilter')}>
        <Button variant="default" onClick={onShowAll}>
          {t('notes.list.showAll')}
        </Button>
      </EmptyState>
    )
  }

  return <EmptyState title={t('notes.list.emptyTitle')} message={t('notes.list.emptyText')} />
}
