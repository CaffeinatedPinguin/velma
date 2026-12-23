import { Alert, Button, Skeleton } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { NoteListResponse } from '../../../shared/api/generated/types'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import { NoteListsStatus } from './model'
import type { NoteListRowActions } from './model'
import styles from './lists.module.css'
import { NoteListInboxRow, NoteListRows } from './NoteListRows'

const SKELETON_ROW_COUNT = 3
const SKELETON_ROWS = Array.from({ length: SKELETON_ROW_COUNT }, (_value, index) => index)

interface NoteListCardProps {
  readonly status: NoteListsStatus
  readonly lists: readonly NoteListResponse[]
  readonly isPhone: boolean
  readonly precisePointer: boolean
  readonly movePending: boolean
  readonly onRetry: () => void
  readonly actions: NoteListRowActions
  readonly onDrop: (activeId: string, overId: string) => void
}

function CardHeader({ precisePointer }: { readonly precisePointer: boolean }): ReactElement {
  const { t } = useTranslation()

  return (
    <div className={styles.cardHeader}>
      <span>{t('notes.lists.cardTitle')}</span>
      {precisePointer ? <span className={styles.cardHint}>{t('notes.lists.dragHint')}</span> : null}
    </div>
  )
}

function LoadingRows({ isPhone }: { readonly isPhone: boolean }): ReactElement {
  return (
    <ul className={styles.list} aria-busy="true">
      <NoteListInboxRow isPhone={isPhone} />
      {SKELETON_ROWS.map((row) => (
        <li key={row} className={styles.skeletonRow}>
          <Skeleton height="1.25rem" />
        </li>
      ))}
    </ul>
  )
}

function LoadError({ onRetry }: { readonly onRetry: () => void }): ReactElement {
  const { t } = useTranslation()

  return (
    <Alert color="red" title={t('notes.lists.loadError')}>
      <Button variant="default" onClick={onRetry} style={{ minHeight: TOUCH_TARGET_REM }}>
        {t('notes.list.retry')}
      </Button>
    </Alert>
  )
}

export function NoteListCard({
  status,
  lists,
  isPhone,
  precisePointer,
  movePending,
  onRetry,
  actions,
  onDrop,
}: NoteListCardProps): ReactElement {
  const { t } = useTranslation()

  if (status === NoteListsStatus.ERROR) {
    return <LoadError onRetry={onRetry} />
  }

  return (
    <section className={styles.card} aria-label={t('notes.lists.cardTitle')}>
      <CardHeader precisePointer={precisePointer} />
      {status === NoteListsStatus.LOADING ? (
        <LoadingRows isPhone={isPhone} />
      ) : (
        <NoteListRows
          lists={lists}
          isPhone={isPhone}
          precisePointer={precisePointer}
          movePending={movePending}
          actions={actions}
          onDrop={onDrop}
        />
      )}
    </section>
  )
}
