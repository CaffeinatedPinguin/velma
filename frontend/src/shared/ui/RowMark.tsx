import type { ReactElement } from 'react'
import type { RowMarkTone } from './rowMarkTone'
import styles from './rowMark.module.css'

/** The coloured bar at the start of a row; the row must also say the same in words. */
export function RowMark({ tone }: { readonly tone?: RowMarkTone | undefined }): ReactElement {
  return <span className={styles.rowMark} data-tone={tone} aria-hidden />
}
