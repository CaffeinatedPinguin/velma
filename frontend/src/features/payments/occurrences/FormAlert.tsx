import { Alert } from '@mantine/core'
import type { ReactElement } from 'react'
import styles from './occurrences.module.css'

/** One red line under the header of a form: the draft stays where it is. */
export function FormAlert({ message }: { readonly message: string }): ReactElement {
  return (
    <div className={styles.notice}>
      <Alert color="red" role="alert">
        {message}
      </Alert>
    </div>
  )
}
