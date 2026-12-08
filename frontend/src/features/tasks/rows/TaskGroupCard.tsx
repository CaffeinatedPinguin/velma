import type { ReactElement, ReactNode } from 'react'
import styles from '../screens.module.css'
import { TaskShortCount } from './TaskShortCount'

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
        <TaskShortCount count={count} className={styles.groupCount} />
        {action === undefined ? null : <span className={styles.groupAction}>{action}</span>}
      </header>
      {children === null ? null : <ul className={styles.groupRows}>{children}</ul>}
    </section>
  )
}
