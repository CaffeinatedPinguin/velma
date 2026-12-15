import { Text, Title } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'
import styles from '../screens.module.css'

interface TaskPageHeaderProps {
  readonly title: string
  /** The date or count next to the title; null while it is not known yet. */
  readonly meta: ReactNode
  readonly action?: ReactNode
}

/**
 * The title with its date or count on one line and an optional control on the right.
 * On the phone the title line is the top bar and the control gets its own row under
 * it (task mockups).
 */
export function TaskPageHeader({ title, meta, action }: TaskPageHeaderProps): ReactElement {
  return (
    <div className={styles.screenHeader}>
      <div className={`app-page-header ${styles.screenHeaderTitle ?? ''}`}>
        <Title order={1} lineClamp={2}>
          {title}
        </Title>
        {meta === null ? null : (
          <Text component="span" className={styles.screenHeaderMeta}>
            {meta}
          </Text>
        )}
      </div>
      {action === undefined ? null : <div className={styles.screenHeaderAction}>{action}</div>}
    </div>
  )
}
