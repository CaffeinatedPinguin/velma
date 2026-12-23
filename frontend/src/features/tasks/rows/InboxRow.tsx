import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import styles from '../tasks.module.css'

interface InboxRowProps {
  readonly isPhone: boolean
}

// The Inbox is virtual: no menu, no handle, always the first row (spec 3).
export function InboxRow({ isPhone }: InboxRowProps): ReactElement {
  const { t } = useTranslation()

  return (
    <li className={styles.row} data-phone={isPhone || undefined} data-fixed>
      <span className={styles.name}>{t('tasks.inbox')}</span>
      <span className={styles.meta}>{t('tasks.defaultList')}</span>
    </li>
  )
}
