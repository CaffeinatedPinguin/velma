import { NavLink } from '@mantine/core'
import { Link } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { RoutePath } from '../../../shared/routing/paths'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import styles from '../tasks.module.css'

interface TaskListNavInboxProps {
  readonly pathname: string
  readonly touch: boolean
  readonly onNavigate?: (() => void) | undefined
}

// The virtual Inbox is always the first entry and has no list id in the API.
export function TaskListNavInbox({
  pathname,
  touch,
  onNavigate,
}: TaskListNavInboxProps): ReactElement {
  const { t } = useTranslation()

  return (
    <NavLink
      component={Link}
      to={RoutePath.LISTS_INBOX}
      active={pathname === RoutePath.LISTS_INBOX}
      label={t('tasks.inbox')}
      className={styles.navItem}
      style={touch ? { minHeight: TOUCH_TARGET_REM } : undefined}
      {...(onNavigate === undefined ? {} : { onClick: onNavigate })}
    />
  )
}
