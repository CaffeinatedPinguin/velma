import { useMediaQuery } from '@mantine/hooks'
import { Link } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { SearchTaskListResponse } from '../../../shared/api/generated/types'
import { taskListPath } from '../../../shared/routing/paths'
import { MOBILE_QUERY } from '../model'
import screenStyles from '../screens.module.css'
import styles from '../tasks.module.css'

interface TaskListResultRowProps {
  readonly list: SearchTaskListResponse
}

/** A found list in the row of the "Moje listy" screen; the whole row opens it. */
export function TaskListResultRow({ list }: TaskListResultRowProps): ReactElement {
  const { t } = useTranslation()
  const phone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })

  return (
    <li className={styles.row} data-phone={phone || undefined}>
      <Link
        to={taskListPath(list.id)}
        className={[styles.rowBody, styles.rowLink].filter(Boolean).join(' ')}
      >
        <span className={styles.name}>{list.name}</span>
        {list.archived ? (
          <span className={screenStyles.taskTag}>{t('tasks.search.archivedList')}</span>
        ) : null}
      </Link>
    </li>
  )
}
