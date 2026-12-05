import { Skeleton } from '@mantine/core'
import type { ReactElement } from 'react'
import styles from '../tasks.module.css'
import { InboxRow } from './InboxRow'

const SKELETON_ROW_COUNT = 3
const SKELETON_ROWS = Array.from({ length: SKELETON_ROW_COUNT }, (_value, index) => index)

interface TaskListLoadingRowsProps {
  readonly isPhone: boolean
}

export function TaskListLoadingRows({ isPhone }: TaskListLoadingRowsProps): ReactElement {
  return (
    <ul className={styles.list} aria-busy="true">
      <InboxRow isPhone={isPhone} />
      {SKELETON_ROWS.map((row) => (
        <li key={row} className={styles.skeletonRow}>
          <Skeleton height="1.25rem" />
        </li>
      ))}
    </ul>
  )
}
