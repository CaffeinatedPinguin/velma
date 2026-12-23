import { Alert, Button, Skeleton, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TagResponse } from '../../../shared/api/generated/types'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import { TagsStatus } from '../model'
import type { TagRowActions } from '../model'
import styles from '../tags.module.css'
import { TagRow } from './TagRow'

const SKELETON_ROW_COUNT = 3
const SKELETON_ROWS = Array.from({ length: SKELETON_ROW_COUNT }, (_value, index) => index)

function LoadingState(): ReactElement {
  return (
    <ul className={styles.list} aria-busy="true">
      {SKELETON_ROWS.map((row) => (
        <li key={row} className={styles.skeletonRow}>
          <Skeleton height="1.25rem" />
        </li>
      ))}
    </ul>
  )
}

function ErrorState({ onRetry }: { readonly onRetry: () => void }): ReactElement {
  const { t } = useTranslation()

  return (
    <Alert color="red" title={t('tags.loadError')}>
      <Button variant="default" onClick={onRetry} style={{ minHeight: TOUCH_TARGET_REM }}>
        {t('common.tryAgain')}
      </Button>
    </Alert>
  )
}

function EmptyState(): ReactElement {
  const { t } = useTranslation()

  return (
    <Text c="dimmed" p="md">
      {t('tags.empty')}
    </Text>
  )
}

interface TagCatalogProps {
  readonly status: TagsStatus
  readonly tags: readonly TagResponse[]
  readonly isPhone: boolean
  readonly onRetry: () => void
  readonly actions: TagRowActions
}

export function TagCatalog({
  status,
  tags,
  isPhone,
  onRetry,
  actions,
}: TagCatalogProps): ReactElement {
  if (status === TagsStatus.LOADING) {
    return (
      <div className={styles.catalog}>
        <LoadingState />
      </div>
    )
  }

  if (status === TagsStatus.ERROR) {
    return <ErrorState onRetry={onRetry} />
  }

  return (
    <div className={styles.catalog}>
      {tags.length === 0 ? (
        <EmptyState />
      ) : (
        <ul className={styles.list}>
          {tags.map((tag) => (
            <TagRow key={tag.id} tag={tag} isPhone={isPhone} actions={actions} />
          ))}
        </ul>
      )}
    </div>
  )
}
