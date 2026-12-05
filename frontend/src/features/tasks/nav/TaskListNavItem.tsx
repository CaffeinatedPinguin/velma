import { NavLink } from '@mantine/core'
import { Link } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import type { TaskListResponse } from '../../../shared/api/generated/types'
import { taskListPath } from '../../../shared/routing/paths'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import styles from '../tasks.module.css'

interface TaskListNavItemProps {
  readonly list: TaskListResponse
  readonly pathname: string
  readonly touch: boolean
  readonly onNavigate?: (() => void) | undefined
}

export function TaskListNavItem({
  list,
  pathname,
  touch,
  onNavigate,
}: TaskListNavItemProps): ReactElement {
  const href = taskListPath(list.id)
  const onClick = onNavigate === undefined ? {} : { onClick: onNavigate }
  const touchStyle = touch ? { minHeight: TOUCH_TARGET_REM } : undefined

  return (
    <NavLink
      component={Link}
      to={href}
      active={pathname === href}
      label={list.name}
      className={styles.navItem}
      style={touchStyle}
      {...onClick}
    />
  )
}
