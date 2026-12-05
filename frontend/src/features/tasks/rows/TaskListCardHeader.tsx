import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import styles from '../tasks.module.css'

interface TaskListCardHeaderProps {
  readonly precisePointer: boolean
}

// The drag hint only appears where a pointer can grab the handle (mockup).
export function TaskListCardHeader({ precisePointer }: TaskListCardHeaderProps): ReactElement {
  const { t } = useTranslation()
  return (
    <div className={styles.cardHeader}>
      <span>{t('tasks.cardTitle')}</span>
      {precisePointer ? <span className={styles.cardHint}>{t('tasks.dragHint')}</span> : null}
    </div>
  )
}
