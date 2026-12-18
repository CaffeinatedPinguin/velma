import { Skeleton } from '@mantine/core'
import type { ReactElement } from 'react'
import styles from './kanban.module.css'

/** The loading state is the board shape, not a spinner on an empty page (mockup). */
export function KanbanSkeleton(): ReactElement {
  return (
    <div className={styles.board} aria-busy data-wide>
      {['one', 'two', 'three'].map((key) => (
        <div key={key} className={styles.column}>
          <Skeleton height="1.5rem" width="60%" />
          <Skeleton height="4.5rem" />
          <Skeleton height="4.5rem" />
        </div>
      ))}
    </div>
  )
}
