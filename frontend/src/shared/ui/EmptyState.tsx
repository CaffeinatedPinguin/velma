import { Text } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'
import styles from './page.module.css'

interface EmptyStateProps {
  readonly title: string
  readonly message?: string
  readonly children?: ReactNode
}

/** The low, centred card of an empty screen. */
export function EmptyState({ title, message, children }: EmptyStateProps): ReactElement {
  return (
    <div className={styles.empty}>
      <Text fw={600}>{title}</Text>
      {message === undefined ? null : (
        <Text size="sm" c="dimmed">
          {message}
        </Text>
      )}
      {children}
    </div>
  )
}
