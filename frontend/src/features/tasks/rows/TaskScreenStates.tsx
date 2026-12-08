import { Alert, Button, Skeleton, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import styles from '../screens.module.css'

const SKELETON_ROW_COUNT = 3
const SKELETON_ROWS = Array.from({ length: SKELETON_ROW_COUNT }, (_value, index) => index)

interface TaskEmptyStateProps {
  readonly title: string
  readonly message: string
}

export function TaskEmptyState({ title, message }: TaskEmptyStateProps): ReactElement {
  return (
    <div className={styles.empty}>
      <Text fw={600}>{title}</Text>
      <Text size="sm" c="dimmed">
        {message}
      </Text>
    </div>
  )
}

interface TaskLoadErrorProps {
  readonly message: string
  readonly onRetry: () => void
}

export function TaskLoadError({ message, onRetry }: TaskLoadErrorProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Alert color="red" title={message}>
      <Button variant="default" onClick={onRetry} style={{ minHeight: TOUCH_TARGET_REM }}>
        {t('common.tryAgain')}
      </Button>
    </Alert>
  )
}

export function TaskLoadingRows(): ReactElement {
  return (
    <ul className={`${styles.groupRows ?? ''} ${styles.loading ?? ''}`} aria-busy="true">
      {SKELETON_ROWS.map((row) => (
        <li key={row} className={styles.skeletonRow}>
          <Skeleton height="1rem" />
        </li>
      ))}
    </ul>
  )
}
