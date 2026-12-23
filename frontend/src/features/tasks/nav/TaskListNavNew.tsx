import { NavLink } from '@mantine/core'
import { IconPlus } from '@tabler/icons-react'
import { Link } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { RoutePath } from '../../../shared/routing/paths'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import styles from '../tasks.module.css'

interface TaskListNavNewProps {
  readonly touch: boolean
  readonly onNavigate?: (() => void) | undefined
}

// The router search param is the only state that asks the page to open the
// editor, so the same entry works in the sidebar and in the phone sheet. The
// NavLink root itself is the router link (Mantine `renderRoot`), so the entry
// carries the same classes and touch target as its neighbours instead of
// wrapping a second navigation element inside a plain anchor.
export function TaskListNavNew({ touch, onNavigate }: TaskListNavNewProps): ReactElement {
  const { t } = useTranslation()

  return (
    <NavLink
      label={t('tasks.newList')}
      leftSection={<IconPlus size="1rem" aria-hidden />}
      className={styles.navItem}
      style={touch ? { minHeight: TOUCH_TARGET_REM } : undefined}
      renderRoot={(rootProps) => <Link {...rootProps} to={RoutePath.LISTS} search={{ new: '1' }} />}
      {...(onNavigate === undefined ? {} : { onClick: onNavigate })}
    />
  )
}
