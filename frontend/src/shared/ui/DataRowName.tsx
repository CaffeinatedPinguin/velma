import type { ReactElement, ReactNode } from 'react'
import styles from './dataTable.module.css'

interface DataRowNameProps {
  /** The `DataRowTitle` of the row. */
  readonly title: ReactNode
  /** Tag labels or a status label after the title. */
  readonly labels?: ReactNode
  /** The facts of the hidden columns, shown under the title in a narrow container. */
  readonly narrow?: ReactNode
}

/**
 * The name cell of a table row: the title with its labels, and under it the
 * facts of the columns a narrow container hides (a phone, or a table narrowed
 * by an open panel).
 */
export function DataRowName({ title, labels, narrow }: DataRowNameProps): ReactElement {
  return (
    <span className={styles.nameBlock}>
      <span className={styles.nameLine}>
        {title}
        {labels}
      </span>
      {narrow === undefined ? null : <span className={styles.narrowSub}>{narrow}</span>}
    </span>
  )
}
