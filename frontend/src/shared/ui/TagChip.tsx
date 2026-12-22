import type { ReactElement } from 'react'
import styles from './tagChip.module.css'

interface TagChipProps {
  readonly name: string
}

/** A tag as a small outlined label; a long name is cut and kept in the title. */
export function TagChip({ name }: TagChipProps): ReactElement {
  return (
    <span className={styles.tagChip} title={name}>
      {name}
    </span>
  )
}
