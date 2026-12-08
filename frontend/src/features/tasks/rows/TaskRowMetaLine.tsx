import type { ReactElement } from 'react'
import styles from '../screens.module.css'

interface TaskRowMetaLineProps {
  readonly due: string | null
  readonly tag: string | null
}

/** The first tag of a row and its due text. */
export function TaskRowMetaLine({ due, tag }: TaskRowMetaLineProps): ReactElement {
  return (
    <>
      {tag === null ? null : (
        <span className={styles.taskTag} title={tag}>
          {tag}
        </span>
      )}
      {due === null ? null : <span className={styles.taskDue}>{due}</span>}
    </>
  )
}
