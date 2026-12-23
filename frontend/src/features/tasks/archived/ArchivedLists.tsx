import { Alert, Button, Collapse, UnstyledButton } from '@mantine/core'
import { IconChevronDown, IconChevronRight } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskListResponse } from '../../../shared/api/generated/types'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import { TaskListsStatus } from '../model'
import type { ArchivedListActions } from '../model'
import styles from '../tasks.module.css'
import { ArchivedListRows } from './ArchivedListRows'

interface ArchivedListsProps {
  readonly lists: readonly TaskListResponse[]
  readonly status: TaskListsStatus
  readonly isPhone: boolean
  readonly opened: boolean
  readonly archivePending: boolean
  readonly onToggle: () => void
  readonly onRetry: () => void
  readonly actions: ArchivedListActions
}

interface ArchivedSectionProps {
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

/** The collapsible section of the accepted mockup, with the rows it holds. */
function ArchivedSection({
  lists,
  isPhone,
  opened,
  archivePending,
  onToggle,
  actions,
}: ArchivedSectionProps): ReactElement {
  const { t } = useTranslation()
  const contentId = useId()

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

/** A failed load with its retry, in the place the section would take. */
function ArchivedLoadError({ onRetry }: { readonly onRetry: () => void }): ReactElement {
  const { t } = useTranslation()

  return (
    <Alert color="red" title={t('tasks.archivedLoadError')}>
      <Button variant="default" onClick={onRetry} style={{ minHeight: TOUCH_TARGET_REM }}>
        {t('common.tryAgain')}
      </Button>
    </Alert>
  )
}

// The owner's addition beyond the mockup: the section exists only while the
// catalog is loaded and holds an archived list (spec 4). A failed load is a
// state of its own, not an empty archive.
export function ArchivedLists({
  lists,
  status,
  isPhone,
  opened,
  archivePending,
  onToggle,
  onRetry,
  actions,
}: ArchivedListsProps): ReactElement | null {
  if (status === TaskListsStatus.ERROR) {
    return <ArchivedLoadError onRetry={onRetry} />
  }

  if (lists.length === 0) {
    return null
  }

  return (
    <ArchivedSection
      lists={lists}
      isPhone={isPhone}
      opened={opened}
      archivePending={archivePending}
      onToggle={onToggle}
      actions={actions}
    />
  )
}
