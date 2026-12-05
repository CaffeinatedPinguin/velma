import { Button, Collapse } from '@mantine/core'
import type { ReactElement } from 'react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskListResponse } from '../../../shared/api/generated/types'
import type { ArchivedListActions } from '../model'
import styles from '../tasks.module.css'
import { ArchivedListRows } from './ArchivedListRows'

interface ArchivedListsProps {
  readonly lists: readonly TaskListResponse[]
  readonly isPhone: boolean
  readonly opened: boolean
  readonly archivePending: boolean
  readonly onToggle: () => void
  readonly actions: ArchivedListActions
}

// The owner's addition beyond the mockup: the section exists only while at
// least one list is archived (spec 4).
export function ArchivedLists({
  lists,
  isPhone,
  opened,
  archivePending,
  onToggle,
  actions,
}: ArchivedListsProps): ReactElement | null {
  const { t } = useTranslation()
  const contentId = useId()
  if (lists.length === 0) {
    return null
  }
  return (
    <section className={styles.archived} aria-label={t('tasks.archivedHeading')}>
      <Button
        variant="subtle"
        color="gray"
        className={styles.sectionToggle}
        aria-expanded={opened}
        aria-controls={contentId}
        onClick={onToggle}
      >
        {t('tasks.archivedHeading')}
      </Button>
      <Collapse expanded={opened} id={contentId}>
        <div className={styles.card}>
          <ArchivedListRows
            lists={lists}
            isPhone={isPhone}
            pending={archivePending}
            actions={actions}
          />
        </div>
      </Collapse>
    </section>
  )
}
