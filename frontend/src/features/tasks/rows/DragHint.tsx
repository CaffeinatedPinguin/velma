import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import styles from '../tasks.module.css'

/** The drag hint at the right end of a card header; only where a handle can be grabbed. */
export function DragHint(): ReactElement {
  const { t } = useTranslation()

  return <span className={styles.cardHint}>{t('tasks.dragHint')}</span>
}
