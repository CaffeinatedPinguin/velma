import type { ReactElement, ReactNode } from 'react'
import { TaskCountText } from './TaskCountText'
import styles from '../screens.module.css'

interface TaskGroupCardProps {
  readonly title: string
  readonly count: number
  readonly overdue?: boolean
  readonly action?: ReactNode
  readonly children: ReactNode
}

/** One group card: a header strip with the title, count and an optional action. */
export function TaskGroupCard({
  title,
  count,
  overdue = false,
  action,
  children,
}: TaskGroupCardProps): ReactElement {
  return (
    <section className={styles.group} aria-label={title}>
      <header className={styles.groupHeader} data-overdue={overdue}>
        <h2 className={styles.groupTitle}>{title}</h2>
        <span className={styles.groupCount}>
          <TaskCountText count={count} />
        </span>
        {action === undefined ? null : <span className={styles.groupAction}>{action}</span>}
      </header>
      {children === null ? null : <ul className={styles.groupRows}>{children}</ul>}
    </section>
  )
}
