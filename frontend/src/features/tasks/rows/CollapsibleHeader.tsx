import { UnstyledButton } from '@mantine/core'
import { IconChevronDown, IconChevronRight } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import styles from '../screens.module.css'
import { TaskShortCount } from './TaskShortCount'

interface CollapsibleHeaderProps {
  readonly title: string
  /** Null while the number of rows is not known yet. */
  readonly count: number | null
  readonly expanded: boolean
  readonly onToggle: () => void
}

/** The header of a collapsed section: the whole bar opens and closes it. */
export function CollapsibleHeader({
  title,
  count,
  expanded,
  onToggle,
}: CollapsibleHeaderProps): ReactElement {
  const { t } = useTranslation()
  const Chevron = expanded ? IconChevronDown : IconChevronRight

  return (
    <h2 className={styles.collapsibleHeading}>
      <UnstyledButton
        className={styles.completedHeader}
        aria-expanded={expanded}
        title={expanded ? t('tasks.list.hideSection') : t('tasks.list.showSection')}
        onClick={onToggle}
      >
        <Chevron size="1rem" aria-hidden />
        <span className={styles.groupTitle}>{title}</span>
        {count === null ? null : <TaskShortCount count={count} className={styles.completedCount} />}
      </UnstyledButton>
    </h2>
  )
}
