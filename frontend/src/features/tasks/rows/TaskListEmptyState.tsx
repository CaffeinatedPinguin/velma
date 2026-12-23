import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import styles from '../tasks.module.css'

export function TaskListEmptyState(): ReactElement {
  const { t } = useTranslation()

  return (
    <div className={styles.empty}>
      <p>{t('tasks.empty')}</p>
    </div>
  )
}
