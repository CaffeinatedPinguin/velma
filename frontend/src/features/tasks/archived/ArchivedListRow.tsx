import { Button } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskListResponse } from '../../../shared/api/generated/types'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import type { ArchivedListActions } from '../model'
import styles from '../tasks.module.css'

interface ArchivedListRowProps {
  readonly list: TaskListResponse
  readonly isPhone: boolean
  /** A restore in flight disables the next one instead of dropping it. */
  readonly pending: boolean
  readonly actions: ArchivedListActions
}

export function ArchivedListRow({
  list,
  isPhone,
  pending,
  actions,
}: ArchivedListRowProps): ReactElement {
  const { t } = useTranslation()
  const touchTarget = isPhone ? { minHeight: TOUCH_TARGET_REM } : {}
  const compact = isPhone ? {} : { size: 'compact-sm' as const }

  return (
    <li className={styles.row} data-phone={isPhone || undefined}>
      <span className={styles.name}>{list.name}</span>
      <span className={styles.rowActions}>
        <Button
          variant="subtle"
          disabled={pending}
          {...compact}
          style={touchTarget}
          onClick={() => {
            actions.onRestore(list)
          }}
        >
          {t('tasks.restore')}
        </Button>
        <Button
          variant="subtle"
          color="red"
          {...compact}
          style={touchTarget}
          onClick={() => {
            actions.onDelete(list)
          }}
        >
          {t('tasks.deleteList')}
        </Button>
      </span>
    </li>
  )
}
