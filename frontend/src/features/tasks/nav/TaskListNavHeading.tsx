import { Anchor } from '@mantine/core'
import { Link } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { RoutePath } from '../../../shared/routing/paths'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import styles from '../tasks.module.css'

interface TaskListNavHeadingProps {
  readonly touch: boolean
  readonly onNavigate?: (() => void) | undefined
}

// The section header opens the management page; it is not a list row.
export function TaskListNavHeading({ touch, onNavigate }: TaskListNavHeadingProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Anchor
      component={Link}
      to={RoutePath.LISTS}
      className={styles.navHeading}
      style={touch ? { minHeight: TOUCH_TARGET_REM } : undefined}
      {...(onNavigate === undefined ? {} : { onClick: onNavigate })}
    >
      {t('tasks.heading')}
    </Anchor>
  )
}
