import { Collapse, UnstyledButton } from '@mantine/core'
import { IconChevronDown, IconChevronRight } from '@tabler/icons-react'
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

function SectionChevron({ opened }: { readonly opened: boolean }): ReactElement {
  const Chevron = opened ? IconChevronDown : IconChevronRight
  return <Chevron size="1rem" aria-hidden />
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
    <section
      className={`${styles.card ?? ''} ${styles.archived ?? ''}`}
      aria-label={t('tasks.archivedHeading')}
    >
      <UnstyledButton
        className={styles.sectionToggle}
        aria-label={t('tasks.archivedHeading')}
        aria-expanded={opened}
        aria-controls={contentId}
        onClick={onToggle}
      >
        <span>{t('tasks.archivedHeading')}</span>
        <span className={styles.sectionCount}>{lists.length}</span>
        <SectionChevron opened={opened} />
      </UnstyledButton>
      <Collapse expanded={opened} id={contentId}>
        <ArchivedListRows
          lists={lists}
          isPhone={isPhone}
          pending={archivePending}
          actions={actions}
        />
      </Collapse>
    </section>
  )
}
