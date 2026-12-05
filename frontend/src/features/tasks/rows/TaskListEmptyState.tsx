import { Button } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import styles from '../tasks.module.css'

interface TaskListEmptyStateProps {
  readonly onCreate: () => void
}

export function TaskListEmptyState({ onCreate }: TaskListEmptyStateProps): ReactElement {
  const { t } = useTranslation()
  return (
    <div className={styles.empty}>
      <p>{t('tasks.empty')}</p>
      <Button variant="default" onClick={onCreate} style={{ minHeight: TOUCH_TARGET_REM }}>
        {t('tasks.newList')}
      </Button>
    </div>
  )
}
