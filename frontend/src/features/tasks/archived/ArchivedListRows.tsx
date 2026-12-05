import type { ReactElement } from 'react'
import type { TaskListResponse } from '../../../shared/api/generated/types'
import type { ArchivedListActions } from '../model'
import styles from '../tasks.module.css'
import { ArchivedListRow } from './ArchivedListRow'

interface ArchivedListRowsProps {
  readonly lists: readonly TaskListResponse[]
  readonly isPhone: boolean
  readonly pending: boolean
  readonly actions: ArchivedListActions
}

// The rows of the archived section; the section itself owns the collapse and
// the touch-target wrapper, so this stays a plain list (round 5).
export function ArchivedListRows({
  lists,
  isPhone,
  pending,
  actions,
}: ArchivedListRowsProps): ReactElement {
  return (
    <ul className={styles.list}>
      {lists.map((list) => (
        <ArchivedListRow
          key={list.id}
          list={list}
          isPhone={isPhone}
          pending={pending}
          actions={actions}
        />
      ))}
    </ul>
  )
}
